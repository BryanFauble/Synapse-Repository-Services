package org.sagebionetworks.repo.manager.curation;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Date;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.apache.commons.codec.digest.DigestUtils;
import org.sagebionetworks.repo.model.curation.execution.TaskExecutorConsent;
import org.sagebionetworks.repo.model.curation.execution.TaskExecutorRegistration;
import org.sagebionetworks.repo.model.dbo.auth.OAuthClientTokenExchangePolicyDao;
import org.sagebionetworks.repo.model.dbo.curation.TaskExecutorConsentDao;
import org.sagebionetworks.repo.model.dbo.curation.TaskExecutorDao;
import org.sagebionetworks.repo.model.oauth.OAuthClientTokenExchangePolicy;
import org.sagebionetworks.repo.model.oauth.OAuthScope;
import org.sagebionetworks.repo.transactions.WriteTransaction;
import org.sagebionetworks.util.Clock;
import org.springframework.stereotype.Service;

/**
 * Records and checks each user's consent that an executor acts as them for one curation task. A consent is to the
 * scopes of the executor's exchange policy, so a change to the policy's maxScopes leaves every consent to it unusable.
 */
@Service
public class TaskExecutorConsentManager {

	static final Duration CONSENT_LIFETIME = Duration.ofDays(365);
	static final Duration EXPIRY_WARNING = Duration.ofDays(30);
	static final long WARNINGS_PER_CYCLE = 10L;

	private final TaskExecutorConsentDao consentDao;
	private final TaskExecutorDao taskExecutorDao;
	private final OAuthClientTokenExchangePolicyDao exchangePolicyDao;
	private final Clock clock;

	public TaskExecutorConsentManager(TaskExecutorConsentDao consentDao, TaskExecutorDao taskExecutorDao,
			OAuthClientTokenExchangePolicyDao exchangePolicyDao, Clock clock) {
		this.consentDao = consentDao;
		this.taskExecutorDao = taskExecutorDao;
		this.exchangePolicyDao = exchangePolicyDao;
		this.clock = clock;
	}

	static String getScopeHash(List<OAuthScope> scopes) {
		return DigestUtils.sha256Hex(scopes.stream().map(OAuthScope::name).sorted().collect(Collectors.joining(" ")));
	}

	/**
	 * Replaces the task's consents with the principal's consent to each executor. A consent the principal gives expires
	 * {@link #CONSENT_LIFETIME} from now; a derived consent has its source's expiresOn. Either way, every consent that
	 * derives from the task's takes the new expiresOn.
	 *
	 * @param source the consent the new ones derive from, of the same principal for another task, or null when the
	 *               principal gives them
	 * @throws IllegalArgumentException if an executor's OAuth client has no exchange policy that allows execution consent
	 */
	@WriteTransaction
	public void grant(Long taskId, Long principalId, Collection<TaskExecutorRegistration> executors, TaskExecutorConsent source) {
		Map<String, String> scopeHashes = new LinkedHashMap<>();
		for (TaskExecutorRegistration executor : executors) {
			OAuthClientTokenExchangePolicy policy = getConsentPolicy(executor.getOauthClientId()).orElseThrow(() -> new IllegalArgumentException(
					"The OAuth client " + executor.getOauthClientId() + " has no exchange policy that allows execution consent."));
			scopeHashes.put(executor.getExecutorId(), getScopeHash(policy.getMaxScopes()));
		}
		Date now = clock.now();
		Date expiresOn = source == null ? new Date(now.getTime() + CONSENT_LIFETIME.toMillis()) : source.getExpiresOn();
		consentDao.replaceTaskConsents(taskId, principalId, scopeHashes, now, expiresOn, source == null ? null : source.getTaskId());
	}

	/**
	 * A consent is live while it has not expired, the executor's exchange policy allows execution consent with the
	 * scopes it had when the consent was given, and the consent it derives from, of the same principal to the same
	 * executor for its sourceTaskId, is live.
	 *
	 * @return the principal's live consent to the executor for the task, if there is one
	 */
	public Optional<TaskExecutorConsent> getLiveConsent(Long taskId, Long principalId, String executorId) {
		Optional<String> scopeHash = taskExecutorDao.get(executorId).flatMap(executor -> getConsentPolicy(executor.getOauthClientId()))
				.map(policy -> getScopeHash(policy.getMaxScopes()));
		if (scopeHash.isEmpty()) {
			return Optional.empty();
		}
		Date now = clock.now();
		Optional<TaskExecutorConsent> consent = consentDao.getUnexpired(taskId, principalId, executorId, scopeHash.get(), now);
		Set<Long> chain = new HashSet<>(Set.of(taskId));
		for (Optional<TaskExecutorConsent> link = consent; link.isPresent() && link.get().getSourceTaskId() != null;) {
			Long sourceTaskId = link.get().getSourceTaskId();
			// A chain that comes back to a task it passed has no consent that the principal gave
			if (!chain.add(sourceTaskId)) {
				return Optional.empty();
			}
			link = consentDao.getUnexpired(sourceTaskId, principalId, executorId, scopeHash.get(), now);
			if (link.isEmpty()) {
				return Optional.empty();
			}
		}
		return consent;
	}

	private Optional<OAuthClientTokenExchangePolicy> getConsentPolicy(String clientId) {
		return exchangePolicyDao.get(clientId).filter(policy -> Boolean.TRUE.equals(policy.getAllowExecutionConsent()));
	}

	/**
	 * @return the task's consents, ordered by executorId
	 */
	public List<TaskExecutorConsent> list(Long taskId) {
		return consentDao.list(taskId);
	}

	/**
	 * Deletes the task's consents and every consent that derives from them, transitively.
	 *
	 * @return the IDs of the task and of every task that lost a consent
	 */
	@WriteTransaction
	public Set<Long> revokeTask(Long taskId) {
		return consentDao.deleteWithDerived(taskId);
	}

	/**
	 * Deletes the principal's consents to the executor, for every task. A consent that derives from one of them is of
	 * the same principal to the same executor, so it goes too.
	 *
	 * @return the IDs of the tasks that lost a consent
	 */
	@WriteTransaction
	public Set<Long> revokeExecutor(Long principalId, String executorId) {
		return consentDao.deleteForPrincipalAndExecutor(principalId, executorId);
	}

	/**
	 * Deletes every consent of the principal.
	 */
	@WriteTransaction
	public void revokeAll(Long principalId) {
		consentDao.deleteForPrincipal(principalId);
	}

	/**
	 * Claims the warnings due for consents that their principal gave and that expire within {@link #EXPIRY_WARNING}, so
	 * that each is warned of once, whoever else claims at the same time.
	 *
	 * @return the consents whose principal this call is to warn
	 */
	@WriteTransaction
	public List<TaskExecutorConsent> claimExpiryWarnings() {
		Date now = clock.now();
		List<TaskExecutorConsent> claimed = new ArrayList<>();
		for (TaskExecutorConsent consent : consentDao.getConsentsToWarn(now, new Date(now.getTime() + EXPIRY_WARNING.toMillis()),
				WARNINGS_PER_CYCLE)) {
			if (consentDao.setWarned(consent.getTaskId(), Long.valueOf(consent.getPrincipalId()), consent.getExecutorId())) {
				claimed.add(consent);
			}
		}
		return claimed;
	}
}
