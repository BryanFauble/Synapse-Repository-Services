package org.sagebionetworks.repo.model.dbo.curation;

import java.sql.Timestamp;
import java.util.ArrayDeque;
import java.util.Date;
import java.util.Deque;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.sagebionetworks.ids.IdGenerator;
import org.sagebionetworks.ids.IdType;
import org.sagebionetworks.repo.model.curation.execution.TaskExecutorConsent;
import org.sagebionetworks.repo.transactions.WriteTransaction;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class TaskExecutorConsentDaoImpl implements TaskExecutorConsentDao {

	private static final RowMapper<DBOTaskExecutorConsent> ROW_MAPPER = new DBOTaskExecutorConsent().getTableMapping();

	private final JdbcTemplate jdbcTemplate;
	private final IdGenerator idGenerator;

	public TaskExecutorConsentDaoImpl(JdbcTemplate jdbcTemplate, IdGenerator idGenerator) {
		this.jdbcTemplate = jdbcTemplate;
		this.idGenerator = idGenerator;
	}

	@Override
	@WriteTransaction
	public void replaceTaskConsents(Long taskId, Long principalId, Map<String, String> scopeHashes, Date grantedOn, Date expiresOn,
			Long sourceTaskId) {
		jdbcTemplate.update("DELETE FROM TASK_EXECUTOR_CONSENT WHERE TASK_ID = ?", taskId);
		for (Map.Entry<String, String> executor : scopeHashes.entrySet()) {
			jdbcTemplate.update("INSERT INTO TASK_EXECUTOR_CONSENT (ID, ETAG, TASK_ID, PRINCIPAL_ID, EXECUTOR_ID, SCOPE_HASH, GRANTED_ON,"
					+ " EXPIRES_ON, SOURCE_TASK_ID, WARNED_ON) VALUES (?, UUID(), ?, ?, ?, ?, ?, ?, ?, NULL)",
					idGenerator.generateNewId(IdType.TASK_EXECUTOR_CONSENT_ID), taskId, principalId, executor.getKey(), executor.getValue(),
					new Timestamp(grantedOn.getTime()), new Timestamp(expiresOn.getTime()), sourceTaskId);
		}
		// A derived consent follows its source's expiresOn
		Timestamp expires = new Timestamp(expiresOn.getTime());
		for (Long source : getTaskWithDerivedForUpdate(taskId)) {
			jdbcTemplate.update("UPDATE TASK_EXECUTOR_CONSENT SET EXPIRES_ON = ?, ETAG = UUID() WHERE SOURCE_TASK_ID = ?", expires, source);
		}
	}

	@Override
	public Optional<TaskExecutorConsent> getUnexpired(Long taskId, Long principalId, String executorId, String scopeHash, Date now) {
		return jdbcTemplate.query("SELECT * FROM TASK_EXECUTOR_CONSENT WHERE TASK_ID = ? AND PRINCIPAL_ID = ? AND EXECUTOR_ID = ?"
				+ " AND SCOPE_HASH = ? AND EXPIRES_ON > ?", ROW_MAPPER, taskId, principalId, executorId, scopeHash, new Timestamp(now.getTime()))
				.stream().findFirst().map(TaskExecutorConsentDaoImpl::toDto);
	}

	@Override
	public List<TaskExecutorConsent> list(Long taskId) {
		return jdbcTemplate.query("SELECT * FROM TASK_EXECUTOR_CONSENT WHERE TASK_ID = ? ORDER BY EXECUTOR_ID, PRINCIPAL_ID", ROW_MAPPER, taskId)
				.stream().map(TaskExecutorConsentDaoImpl::toDto).collect(Collectors.toList());
	}

	@Override
	@WriteTransaction
	public Set<Long> deleteWithDerived(Long taskId) {
		Set<Long> taskIds = getTaskWithDerivedForUpdate(taskId);
		jdbcTemplate.update("DELETE FROM TASK_EXECUTOR_CONSENT WHERE TASK_ID = ?", taskId);
		for (Long source : taskIds) {
			jdbcTemplate.update("DELETE FROM TASK_EXECUTOR_CONSENT WHERE SOURCE_TASK_ID = ?", source);
		}
		return taskIds;
	}

	/**
	 * @return the task and every task with a consent that derives from its consents, transitively, holding their consents'
	 *         row locks until the transaction ends
	 */
	private Set<Long> getTaskWithDerivedForUpdate(Long taskId) {
		Set<Long> taskIds = new LinkedHashSet<>();
		taskIds.add(taskId);
		Deque<Long> sources = new ArrayDeque<>(taskIds);
		while (!sources.isEmpty()) {
			for (Long derived : jdbcTemplate.queryForList("SELECT DISTINCT TASK_ID FROM TASK_EXECUTOR_CONSENT WHERE SOURCE_TASK_ID = ? FOR UPDATE",
					Long.class, sources.pop())) {
				// Two tasks whose runs saved each other derive from each other
				if (taskIds.add(derived)) {
					sources.push(derived);
				}
			}
		}
		return taskIds;
	}

	@Override
	@WriteTransaction
	public Set<Long> deleteForPrincipalAndExecutor(Long principalId, String executorId) {
		Set<Long> taskIds = new LinkedHashSet<>(jdbcTemplate.queryForList(
				"SELECT DISTINCT TASK_ID FROM TASK_EXECUTOR_CONSENT WHERE PRINCIPAL_ID = ? AND EXECUTOR_ID = ? FOR UPDATE", Long.class,
				principalId, executorId));
		jdbcTemplate.update("DELETE FROM TASK_EXECUTOR_CONSENT WHERE PRINCIPAL_ID = ? AND EXECUTOR_ID = ?", principalId, executorId);
		return taskIds;
	}

	@Override
	@WriteTransaction
	public void deleteForPrincipal(Long principalId) {
		jdbcTemplate.update("DELETE FROM TASK_EXECUTOR_CONSENT WHERE PRINCIPAL_ID = ?", principalId);
	}

	@Override
	public List<TaskExecutorConsent> getConsentsToWarn(Date now, Date expiresBy, long limit) {
		// The (WARNED_ON, EXPIRES_ON) index serves both the filter and the order
		return jdbcTemplate.query("SELECT * FROM TASK_EXECUTOR_CONSENT WHERE WARNED_ON IS NULL AND EXPIRES_ON > ? AND EXPIRES_ON <= ?"
				+ " AND SOURCE_TASK_ID IS NULL ORDER BY EXPIRES_ON, ID LIMIT ?", ROW_MAPPER, new Timestamp(now.getTime()),
				new Timestamp(expiresBy.getTime()), limit).stream().map(TaskExecutorConsentDaoImpl::toDto).collect(Collectors.toList());
	}

	@Override
	@WriteTransaction
	public boolean setWarned(Long taskId, Long principalId, String executorId) {
		return jdbcTemplate.update("UPDATE TASK_EXECUTOR_CONSENT SET WARNED_ON = NOW(3), ETAG = UUID()"
				+ " WHERE TASK_ID = ? AND PRINCIPAL_ID = ? AND EXECUTOR_ID = ? AND WARNED_ON IS NULL", taskId, principalId, executorId) == 1;
	}

	private static TaskExecutorConsent toDto(DBOTaskExecutorConsent dbo) {
		return new TaskExecutorConsent()
				.setTaskId(dbo.getTaskId())
				.setPrincipalId(dbo.getPrincipalId().toString())
				.setExecutorId(dbo.getExecutorId())
				.setGrantedOn(new Date(dbo.getGrantedOn().getTime()))
				.setExpiresOn(new Date(dbo.getExpiresOn().getTime()))
				.setSourceTaskId(dbo.getSourceTaskId());
	}

}
