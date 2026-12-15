package org.sagebionetworks.repo.model.dbo.curation;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

import org.sagebionetworks.repo.model.dbo.FieldColumn;
import org.sagebionetworks.repo.model.dbo.MigratableDatabaseObject;
import org.sagebionetworks.repo.model.dbo.TableMapping;
import org.sagebionetworks.repo.model.dbo.migration.BasicMigratableTableTranslation;
import org.sagebionetworks.repo.model.dbo.migration.MigratableTableTranslation;
import org.sagebionetworks.repo.model.migration.MigrationType;
import org.sagebionetworks.repo.model.query.jdo.SqlConstants;

/**
 * A user's consent that an executor acts as them for one curation task, with the scope hash of the executor's exchange
 * policy when the consent was given and when the user was warned of its expiry.
 */
public class DBOTaskExecutorConsent implements MigratableDatabaseObject<DBOTaskExecutorConsent, DBOTaskExecutorConsent> {

	private static final FieldColumn[] FIELDS = new FieldColumn[] {
			new FieldColumn("id", SqlConstants.COL_TASK_EXECUTOR_CONSENT_ID, true).withIsBackupId(true),
			new FieldColumn("etag", SqlConstants.COL_TASK_EXECUTOR_CONSENT_ETAG).withIsEtag(true),
			new FieldColumn("taskId", SqlConstants.COL_TASK_EXECUTOR_CONSENT_TASK_ID),
			new FieldColumn("principalId", SqlConstants.COL_TASK_EXECUTOR_CONSENT_PRINCIPAL_ID),
			new FieldColumn("executorId", SqlConstants.COL_TASK_EXECUTOR_CONSENT_EXECUTOR_ID),
			new FieldColumn("scopeHash", SqlConstants.COL_TASK_EXECUTOR_CONSENT_SCOPE_HASH),
			new FieldColumn("grantedOn", SqlConstants.COL_TASK_EXECUTOR_CONSENT_GRANTED_ON),
			new FieldColumn("expiresOn", SqlConstants.COL_TASK_EXECUTOR_CONSENT_EXPIRES_ON),
			new FieldColumn("sourceTaskId", SqlConstants.COL_TASK_EXECUTOR_CONSENT_SOURCE_TASK_ID),
			new FieldColumn("warnedOn", SqlConstants.COL_TASK_EXECUTOR_CONSENT_WARNED_ON)
	};

	private static final TableMapping<DBOTaskExecutorConsent> TABLE_MAPPING = new TableMapping<>() {

		@Override
		public DBOTaskExecutorConsent mapRow(ResultSet rs, int rowNum) throws SQLException {
			long sourceTaskId = rs.getLong(SqlConstants.COL_TASK_EXECUTOR_CONSENT_SOURCE_TASK_ID);
			boolean noSourceTask = rs.wasNull();
			return new DBOTaskExecutorConsent()
					.setId(rs.getLong(SqlConstants.COL_TASK_EXECUTOR_CONSENT_ID))
					.setEtag(rs.getString(SqlConstants.COL_TASK_EXECUTOR_CONSENT_ETAG))
					.setTaskId(rs.getLong(SqlConstants.COL_TASK_EXECUTOR_CONSENT_TASK_ID))
					.setPrincipalId(rs.getLong(SqlConstants.COL_TASK_EXECUTOR_CONSENT_PRINCIPAL_ID))
					.setExecutorId(rs.getString(SqlConstants.COL_TASK_EXECUTOR_CONSENT_EXECUTOR_ID))
					.setScopeHash(rs.getString(SqlConstants.COL_TASK_EXECUTOR_CONSENT_SCOPE_HASH))
					.setGrantedOn(rs.getTimestamp(SqlConstants.COL_TASK_EXECUTOR_CONSENT_GRANTED_ON))
					.setExpiresOn(rs.getTimestamp(SqlConstants.COL_TASK_EXECUTOR_CONSENT_EXPIRES_ON))
					.setSourceTaskId(noSourceTask ? null : sourceTaskId)
					.setWarnedOn(rs.getTimestamp(SqlConstants.COL_TASK_EXECUTOR_CONSENT_WARNED_ON));
		}

		@Override
		public String getTableName() {
			return SqlConstants.TABLE_TASK_EXECUTOR_CONSENT;
		}

		@Override
		public String getDDLFileName() {
			return SqlConstants.DDL_TASK_EXECUTOR_CONSENT;
		}

		@Override
		public FieldColumn[] getFieldColumns() {
			return FIELDS;
		}

		@Override
		public Class<? extends DBOTaskExecutorConsent> getDBOClass() {
			return DBOTaskExecutorConsent.class;
		}
	};

	private Long id;
	private String etag;
	private Long taskId;
	private Long principalId;
	private String executorId;
	private String scopeHash;
	private Timestamp grantedOn;
	private Timestamp expiresOn;
	private Long sourceTaskId;
	private Timestamp warnedOn;

	public Long getId() {
		return id;
	}

	public DBOTaskExecutorConsent setId(Long id) {
		this.id = id;
		return this;
	}

	public String getEtag() {
		return etag;
	}

	public DBOTaskExecutorConsent setEtag(String etag) {
		this.etag = etag;
		return this;
	}

	public Long getTaskId() {
		return taskId;
	}

	public DBOTaskExecutorConsent setTaskId(Long taskId) {
		this.taskId = taskId;
		return this;
	}

	public Long getPrincipalId() {
		return principalId;
	}

	public DBOTaskExecutorConsent setPrincipalId(Long principalId) {
		this.principalId = principalId;
		return this;
	}

	public String getExecutorId() {
		return executorId;
	}

	public DBOTaskExecutorConsent setExecutorId(String executorId) {
		this.executorId = executorId;
		return this;
	}

	public String getScopeHash() {
		return scopeHash;
	}

	public DBOTaskExecutorConsent setScopeHash(String scopeHash) {
		this.scopeHash = scopeHash;
		return this;
	}

	public Timestamp getGrantedOn() {
		return grantedOn;
	}

	public DBOTaskExecutorConsent setGrantedOn(Timestamp grantedOn) {
		this.grantedOn = grantedOn;
		return this;
	}

	public Timestamp getExpiresOn() {
		return expiresOn;
	}

	public DBOTaskExecutorConsent setExpiresOn(Timestamp expiresOn) {
		this.expiresOn = expiresOn;
		return this;
	}

	public Long getSourceTaskId() {
		return sourceTaskId;
	}

	public DBOTaskExecutorConsent setSourceTaskId(Long sourceTaskId) {
		this.sourceTaskId = sourceTaskId;
		return this;
	}

	public Timestamp getWarnedOn() {
		return warnedOn;
	}

	public DBOTaskExecutorConsent setWarnedOn(Timestamp warnedOn) {
		this.warnedOn = warnedOn;
		return this;
	}

	@Override
	public TableMapping<DBOTaskExecutorConsent> getTableMapping() {
		return TABLE_MAPPING;
	}

	@Override
	public MigrationType getMigratableTableType() {
		return MigrationType.TASK_EXECUTOR_CONSENT;
	}

	@Override
	public MigratableTableTranslation<DBOTaskExecutorConsent, DBOTaskExecutorConsent> getTranslator() {
		return new BasicMigratableTableTranslation<>();
	}

	@Override
	public Class<? extends DBOTaskExecutorConsent> getBackupClass() {
		return DBOTaskExecutorConsent.class;
	}

	@Override
	public Class<? extends DBOTaskExecutorConsent> getDatabaseObjectClass() {
		return DBOTaskExecutorConsent.class;
	}

	@Override
	public List<MigratableDatabaseObject<?, ?>> getSecondaryTypes() {
		return Collections.emptyList();
	}

	@Override
	public int hashCode() {
		return Objects.hash(etag, executorId, expiresOn, grantedOn, id, principalId, scopeHash, sourceTaskId, taskId, warnedOn);
	}

	@Override
	public boolean equals(Object obj) {
		if (this == obj) {
			return true;
		}
		if (!(obj instanceof DBOTaskExecutorConsent other)) {
			return false;
		}
		return Objects.equals(etag, other.etag) && Objects.equals(executorId, other.executorId)
				&& Objects.equals(expiresOn, other.expiresOn) && Objects.equals(grantedOn, other.grantedOn) && Objects.equals(id, other.id)
				&& Objects.equals(principalId, other.principalId) && Objects.equals(scopeHash, other.scopeHash)
				&& Objects.equals(sourceTaskId, other.sourceTaskId) && Objects.equals(taskId, other.taskId)
				&& Objects.equals(warnedOn, other.warnedOn);
	}

}
