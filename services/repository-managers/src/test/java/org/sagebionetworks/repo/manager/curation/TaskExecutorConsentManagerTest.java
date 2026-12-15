package org.sagebionetworks.repo.manager.curation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.apache.commons.codec.digest.DigestUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.sagebionetworks.repo.model.curation.execution.TaskExecutorConsent;
import org.sagebionetworks.repo.model.curation.execution.TaskExecutorRegistration;
import org.sagebionetworks.repo.model.dbo.auth.OAuthClientTokenExchangePolicyDao;
import org.sagebionetworks.repo.model.dbo.curation.TaskExecutorConsentDao;
import org.sagebionetworks.repo.model.dbo.curation.TaskExecutorDao;
import org.sagebionetworks.repo.model.oauth.OAuthClientTokenExchangePolicy;
import org.sagebionetworks.repo.model.oauth.OAuthScope;
import org.sagebionetworks.util.Clock;

@ExtendWith(MockitoExtension.class)
public class TaskExecutorConsentManagerTest {

	@Mock
	private TaskExecutorConsentDao mockConsentDao;
	@Mock
	private TaskExecutorDao mockTaskExecutorDao;
	@Mock
	private OAuthClientTokenExchangePolicyDao mockExchangePolicyDao;
	@Mock
	private Clock mockClock;

	private TaskExecutorConsentManager manager;

	private static final Long TASK_ID = 987L;
	private static final Long SOURCE_TASK_ID = 555L;
	private static final Long PRINCIPAL_ID = 101L;
	private static final long DAY_MS = 24L * 3600L * 1000L;
	// The policy's maxScopes, in any order, hash the same
	private static final String INTAKE_HASH = DigestUtils.sha256Hex("download modify view");
	private static final String CIRRO_HASH = DigestUtils.sha256Hex("view");

	private final Date now = new Date(1_700_000_000_000L);
	private TaskExecutorRegistration intake;
	private TaskExecutorRegistration cirro;

	@BeforeEach
	public void before() {
		manager = new TaskExecutorConsentManager(mockConsentDao, mockTaskExecutorDao, mockExchangePolicyDao, mockClock);
		intake = new TaskExecutorRegistration().setExecutorId("intake").setOauthClientId("555");
		cirro = new TaskExecutorRegistration().setExecutorId("cirro").setOauthClientId("666");
	}

	private static OAuthClientTokenExchangePolicy policy(String clientId, List<OAuthScope> maxScopes) {
		return new OAuthClientTokenExchangePolicy().setClientId(clientId).setMaxScopes(maxScopes).setAllowExecutionConsent(true);
	}

	private void stubPolicies() {
		when(mockExchangePolicyDao.get("555")).thenReturn(Optional.of(policy("555", List.of(OAuthScope.view, OAuthScope.modify, OAuthScope.download))));
		when(mockExchangePolicyDao.get("666")).thenReturn(Optional.of(policy("666", List.of(OAuthScope.view))));
	}

	private static TaskExecutorConsent consent(Long taskId, String executorId, Long sourceTaskId) {
		return new TaskExecutorConsent().setTaskId(taskId).setPrincipalId(PRINCIPAL_ID.toString()).setExecutorId(executorId)
				.setGrantedOn(new Date(1_690_000_000_000L)).setExpiresOn(new Date(1_721_536_000_000L)).setSourceTaskId(sourceTaskId);
	}

	private static Map<String, String> hashes(String... executorIdsAndHashes) {
		Map<String, String> hashes = new LinkedHashMap<>();
		for (int i = 0; i < executorIdsAndHashes.length; i += 2) {
			hashes.put(executorIdsAndHashes[i], executorIdsAndHashes[i + 1]);
		}
		return hashes;
	}

	@Test
	public void testGrantWithOwnConsent() {
		stubPolicies();
		when(mockClock.now()).thenReturn(now);

		// call under test
		manager.grant(TASK_ID, PRINCIPAL_ID, List.of(intake, cirro, intake), null);

		// A consent the principal gives lasts 365 days, once per executor
		verify(mockConsentDao).replaceTaskConsents(TASK_ID, PRINCIPAL_ID, hashes("intake", INTAKE_HASH, "cirro", CIRRO_HASH), now,
				new Date(now.getTime() + 365L * DAY_MS), null);
	}

	@Test
	public void testGrantWithDerivedConsent() {
		stubPolicies();
		when(mockClock.now()).thenReturn(now);
		TaskExecutorConsent source = consent(SOURCE_TASK_ID, "apply", null);

		// call under test
		manager.grant(TASK_ID, PRINCIPAL_ID, List.of(intake, cirro), source);

		// A derived consent expires with its source
		verify(mockConsentDao).replaceTaskConsents(TASK_ID, PRINCIPAL_ID, hashes("intake", INTAKE_HASH, "cirro", CIRRO_HASH), now,
				source.getExpiresOn(), SOURCE_TASK_ID);
	}

	@Test
	public void testGrantWithNoExchangePolicy() {
		when(mockExchangePolicyDao.get("555")).thenReturn(Optional.empty());

		String message = assertThrows(IllegalArgumentException.class, () -> {
			// call under test
			manager.grant(TASK_ID, PRINCIPAL_ID, List.of(intake), null);
		}).getMessage();

		assertEquals("The OAuth client 555 has no exchange policy that allows execution consent.", message);
		verifyNoInteractions(mockConsentDao);
	}

	@Test
	public void testGrantWithExecutionConsentDisallowed() {
		when(mockExchangePolicyDao.get("555")).thenReturn(Optional.of(policy("555", List.of(OAuthScope.view)).setAllowExecutionConsent(false)));

		assertThrows(IllegalArgumentException.class, () -> {
			// call under test
			manager.grant(TASK_ID, PRINCIPAL_ID, List.of(intake), null);
		});

		verifyNoInteractions(mockConsentDao);
	}

	private void stubIntakeAt(Date time) {
		when(mockTaskExecutorDao.get("intake")).thenReturn(Optional.of(intake));
		when(mockExchangePolicyDao.get("555")).thenReturn(Optional.of(policy("555", List.of(OAuthScope.download, OAuthScope.view, OAuthScope.modify))));
		when(mockClock.now()).thenReturn(time);
	}

	@Test
	public void testGetLiveConsentWithOwnConsent() {
		stubIntakeAt(now);
		TaskExecutorConsent own = consent(TASK_ID, "intake", null);
		when(mockConsentDao.getUnexpired(TASK_ID, PRINCIPAL_ID, "intake", INTAKE_HASH, now)).thenReturn(Optional.of(own));

		// call under test
		assertEquals(Optional.of(own), manager.getLiveConsent(TASK_ID, PRINCIPAL_ID, "intake"));
	}

	@Test
	public void testGetLiveConsentWithNoConsent() {
		// An expired consent, or one to the policy's earlier maxScopes, is not found
		stubIntakeAt(now);
		when(mockConsentDao.getUnexpired(TASK_ID, PRINCIPAL_ID, "intake", INTAKE_HASH, now)).thenReturn(Optional.empty());

		// call under test
		assertEquals(Optional.empty(), manager.getLiveConsent(TASK_ID, PRINCIPAL_ID, "intake"));
	}

	@Test
	public void testGetLiveConsentWithDerivedConsentAndLiveSources() {
		stubIntakeAt(now);
		Long rootTaskId = 444L;
		TaskExecutorConsent derived = consent(TASK_ID, "intake", SOURCE_TASK_ID);
		when(mockConsentDao.getUnexpired(TASK_ID, PRINCIPAL_ID, "intake", INTAKE_HASH, now)).thenReturn(Optional.of(derived));
		when(mockConsentDao.getUnexpired(SOURCE_TASK_ID, PRINCIPAL_ID, "intake", INTAKE_HASH, now))
				.thenReturn(Optional.of(consent(SOURCE_TASK_ID, "intake", rootTaskId)));
		when(mockConsentDao.getUnexpired(rootTaskId, PRINCIPAL_ID, "intake", INTAKE_HASH, now)).thenReturn(Optional.of(consent(rootTaskId, "intake", null)));

		// call under test
		assertEquals(Optional.of(derived), manager.getLiveConsent(TASK_ID, PRINCIPAL_ID, "intake"));
	}

	@Test
	public void testGetLiveConsentWithDerivedConsentAndSourceGone() {
		stubIntakeAt(now);
		when(mockConsentDao.getUnexpired(TASK_ID, PRINCIPAL_ID, "intake", INTAKE_HASH, now)).thenReturn(Optional.of(consent(TASK_ID, "intake", SOURCE_TASK_ID)));
		when(mockConsentDao.getUnexpired(SOURCE_TASK_ID, PRINCIPAL_ID, "intake", INTAKE_HASH, now)).thenReturn(Optional.empty());

		// call under test
		assertEquals(Optional.empty(), manager.getLiveConsent(TASK_ID, PRINCIPAL_ID, "intake"));
	}

	@Test
	public void testGetLiveConsentWithConsentsDerivedFromEachOther() {
		stubIntakeAt(now);
		when(mockConsentDao.getUnexpired(TASK_ID, PRINCIPAL_ID, "intake", INTAKE_HASH, now)).thenReturn(Optional.of(consent(TASK_ID, "intake", SOURCE_TASK_ID)));
		when(mockConsentDao.getUnexpired(SOURCE_TASK_ID, PRINCIPAL_ID, "intake", INTAKE_HASH, now))
				.thenReturn(Optional.of(consent(SOURCE_TASK_ID, "intake", TASK_ID)));

		// call under test
		assertEquals(Optional.empty(), manager.getLiveConsent(TASK_ID, PRINCIPAL_ID, "intake"));
	}

	@Test
	public void testGetLiveConsentWithNoExecutor() {
		when(mockTaskExecutorDao.get("intake")).thenReturn(Optional.empty());

		// call under test
		assertEquals(Optional.empty(), manager.getLiveConsent(TASK_ID, PRINCIPAL_ID, "intake"));

		verifyNoInteractions(mockConsentDao, mockExchangePolicyDao);
	}

	@Test
	public void testGetLiveConsentWithExecutionConsentDisallowed() {
		when(mockTaskExecutorDao.get("intake")).thenReturn(Optional.of(intake));
		when(mockExchangePolicyDao.get("555")).thenReturn(Optional.of(policy("555", List.of(OAuthScope.view)).setAllowExecutionConsent(false)));

		// call under test
		assertEquals(Optional.empty(), manager.getLiveConsent(TASK_ID, PRINCIPAL_ID, "intake"));

		verifyNoInteractions(mockConsentDao);
	}

	@Test
	public void testClaimExpiryWarnings() {
		when(mockClock.now()).thenReturn(now);
		TaskExecutorConsent claimed = consent(TASK_ID, "intake", null);
		TaskExecutorConsent claimedElsewhere = consent(TASK_ID, "cirro", null);
		when(mockConsentDao.getConsentsToWarn(now, new Date(now.getTime() + 30L * DAY_MS), TaskExecutorConsentManager.WARNINGS_PER_CYCLE))
				.thenReturn(List.of(claimed, claimedElsewhere));
		when(mockConsentDao.setWarned(TASK_ID, PRINCIPAL_ID, "intake")).thenReturn(true);
		// Another worker recorded its warning first
		when(mockConsentDao.setWarned(TASK_ID, PRINCIPAL_ID, "cirro")).thenReturn(false);

		// call under test
		List<TaskExecutorConsent> result = manager.claimExpiryWarnings();

		assertEquals(List.of(claimed), result);
	}

	@Test
	public void testClaimExpiryWarningsWithNoneDue() {
		when(mockClock.now()).thenReturn(now);
		when(mockConsentDao.getConsentsToWarn(now, new Date(now.getTime() + 30L * DAY_MS), TaskExecutorConsentManager.WARNINGS_PER_CYCLE))
				.thenReturn(List.of());

		// call under test
		assertEquals(List.of(), manager.claimExpiryWarnings());

		verify(mockConsentDao, never()).setWarned(any(), any(), any());
	}
}
