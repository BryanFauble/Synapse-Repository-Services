package org.sagebionetworks.repo.model.dbo.curation;

import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.sagebionetworks.repo.model.curation.execution.TaskExecutorConsent;

/**
 * Persists each user's consent that an executor acts as them for one curation task. A consent may derive from the
 * consent of the same user to the same executor for another task, its source; a task's consents all come from its last
 * save, so they share one source, or none.
 */
public interface TaskExecutorConsentDao {

	/**
	 * Replaces the task's consents with the principal's consent to each executor, none of them warned of its expiry, and
	 * gives every consent that derives from the task's, transitively, the same expiresOn.
	 *
	 * @param scopeHashes  the scope hash of each executor's exchange policy, by executorId
	 * @param sourceTaskId the task whose consents the new ones derive from, or null when the principal gives them
	 */
	void replaceTaskConsents(Long taskId, Long principalId, Map<String, String> scopeHashes, Date grantedOn, Date expiresOn,
			Long sourceTaskId);

	/**
	 * @return the principal's consent to the executor for the task, if it was given with the scope hash and expires after
	 *         now
	 */
	Optional<TaskExecutorConsent> getUnexpired(Long taskId, Long principalId, String executorId, String scopeHash, Date now);

	/**
	 * @return the task's consents, ordered by executorId
	 */
	List<TaskExecutorConsent> list(Long taskId);

	/**
	 * Deletes the task's consents and every consent that derives from them, transitively.
	 *
	 * @return the IDs of the task and of every task that lost a consent
	 */
	Set<Long> deleteWithDerived(Long taskId);

	/**
	 * Deletes the principal's consents to the executor, for every task.
	 *
	 * @return the IDs of the tasks that lost a consent
	 */
	Set<Long> deleteForPrincipalAndExecutor(Long principalId, String executorId);

	/**
	 * Deletes the principal's consents, for every task and executor.
	 */
	void deleteForPrincipal(Long principalId);

	/**
	 * @return the consents that derive from no other, whose principal has not been warned, and that expire after now and
	 *         at or before expiresBy, soonest first
	 */
	List<TaskExecutorConsent> getConsentsToWarn(Date now, Date expiresBy, long limit);

	/**
	 * Records that the principal was warned of the consent's expiry, unless they already were.
	 *
	 * @return true if this call recorded it
	 */
	boolean setWarned(Long taskId, Long principalId, String executorId);

}
