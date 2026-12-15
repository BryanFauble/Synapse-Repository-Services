package org.sagebionetworks.repo.model.dbo.curation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.sagebionetworks.repo.model.AuthorizationConstants;
import org.sagebionetworks.repo.model.EntityType;
import org.sagebionetworks.repo.model.Node;
import org.sagebionetworks.repo.model.NodeDAO;
import org.sagebionetworks.repo.model.UserGroup;
import org.sagebionetworks.repo.model.UserGroupDAO;
import org.sagebionetworks.repo.model.auth.OAuthClientDao;
import org.sagebionetworks.repo.model.auth.SectorIdentifier;
import org.sagebionetworks.repo.model.curation.CurationTask;
import org.sagebionetworks.repo.model.curation.execution.ExternalExecutionTaskProperties;
import org.sagebionetworks.repo.model.curation.execution.TaskExecutorConsent;
import org.sagebionetworks.repo.model.curation.execution.TaskExecutorRegistration;
import org.sagebionetworks.repo.model.oauth.OAuthClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.junit.jupiter.SpringExtension;
import org.springframework.transaction.annotation.Transactional;

/**
 * Each test runs in a transaction that rolls back, so a warning worker on the same database, such as a local stack's
 * TaskRunManager.invokeDueRuns, never sees a test's consents and cannot claim their warnings.
 */
@ExtendWith(SpringExtension.class)
@ContextConfiguration(locations = { "classpath:jdomodels-test-context.xml" })
@Transactional("txManager")
class TaskExecutorConsentDaoImplAutowiredTest {

	private static final String HASH_ONE = "a".repeat(64);
	private static final String HASH_TWO = "b".repeat(64);
	// Within TIMESTAMP's range, and with no more than millisecond precision
	private static final Date GRANTED_ON = Date.from(Instant.parse("2030-01-01T00:00:00.123Z"));
	private static final Date EXPIRES_ON = Date.from(Instant.parse("2031-01-01T00:00:00.456Z"));
	private static final Date RENEWED_ON = Date.from(Instant.parse("2030-06-01T00:00:00Z"));
	private static final Date RENEWED_EXPIRES_ON = Date.from(Instant.parse("2031-06-01T00:00:00Z"));

	@Autowired
	private TaskExecutorConsentDao dao;

	@Autowired
	private TaskExecutorDao taskExecutorDao;

	@Autowired
	private CurationTaskDao curationTaskDao;

	@Autowired
	private NodeDAO nodeDao;

	@Autowired
	private UserGroupDAO userGroupDao;

	@Autowired
	private OAuthClientDao oauthClientDao;

	private Long userId;
	private Long otherUserId;
	private String projectId;
	private String sectorIdentifierUri;
	private String executorOne;
	private String executorTwo;

	@BeforeEach
	void before() {
		userId = createUser();
		otherUserId = createUser();

		Node project = new Node();
		project.setName("project-" + UUID.randomUUID());
		project.setNodeType(EntityType.project);
		project.setCreatedByPrincipalId(userId);
		project.setCreatedOn(new Date());
		project.setModifiedByPrincipalId(userId);
		project.setModifiedOn(new Date());
		projectId = nodeDao.createNewNode(project).getId();

		sectorIdentifierUri = "https://" + UUID.randomUUID() + ".org";
		SectorIdentifier sectorIdentifier = new SectorIdentifier();
		sectorIdentifier.setSectorIdentifierUri(sectorIdentifierUri);
		sectorIdentifier.setSecret(UUID.randomUUID().toString());
		sectorIdentifier.setCreatedBy(userId);
		sectorIdentifier.setCreatedOn(new Date().getTime());
		oauthClientDao.createSectorIdentifier(sectorIdentifier);

		executorOne = createExecutor();
		executorTwo = createExecutor();
	}

	private Long createUser() {
		UserGroup user = new UserGroup();
		user.setIsIndividual(true);
		user.setCreationDate(new Date());
		user.setRealmId(AuthorizationConstants.DEFAULT_REALM_ID);
		return userGroupDao.create(user);
	}

	/**
	 * @return the ID of a new executor, registered for a client of its own
	 */
	private String createExecutor() {
		String clientId = oauthClientDao.createOAuthClient(new OAuthClient()
				.setClient_name("executor client " + UUID.randomUUID())
				.setCreatedBy(userId.toString())
				.setSector_identifier(sectorIdentifierUri)
				.setSector_identifier_uri("https://client.uri.com/path/to/json/file")
				.setVerified(true)
				.setEtag(UUID.randomUUID().toString())).getClient_id();
		return taskExecutorDao.create(userId, new TaskExecutorRegistration()
				.setExecutorId("executor-" + UUID.randomUUID())
				.setOauthClientId(clientId)
				.setEndpointUrl("https://abc123.execute-api.us-east-1.amazonaws.com/invoke")
				.setSupportedTaskProperties(List.of(ExternalExecutionTaskProperties.class.getName()))).getExecutorId();
	}

	private Long createTask() {
		return curationTaskDao.createCurationTask(userId, new CurationTask()
				.setProjectId(projectId)
				.setDataType("config:" + UUID.randomUUID())
				.setTaskProperties(new ExternalExecutionTaskProperties().setExecutorId(executorOne).setRunAsPrincipalId(userId)))
				.getTaskId();
	}

	private static Map<String, String> hashes(String... executorIdsAndHashes) {
		Map<String, String> hashes = new LinkedHashMap<>();
		for (int i = 0; i < executorIdsAndHashes.length; i += 2) {
			hashes.put(executorIdsAndHashes[i], executorIdsAndHashes[i + 1]);
		}
		return hashes;
	}

	private TaskExecutorConsent consent(Long taskId, Long principalId, String executorId, Date grantedOn, Date expiresOn, Long sourceTaskId) {
		return new TaskExecutorConsent().setTaskId(taskId).setPrincipalId(principalId.toString()).setExecutorId(executorId)
				.setGrantedOn(grantedOn).setExpiresOn(expiresOn).setSourceTaskId(sourceTaskId);
	}

	/**
	 * @return the executors in the order list() returns their consents
	 */
	private List<String> executorsInOrder() {
		return executorOne.compareTo(executorTwo) < 0 ? List.of(executorOne, executorTwo) : List.of(executorTwo, executorOne);
	}

	@Test
	void testReplaceTaskConsentsWithOwnConsent() {
		Long taskId = createTask();
		Long decoyTaskId = createTask();
		dao.replaceTaskConsents(decoyTaskId, otherUserId, hashes(executorOne, HASH_TWO), RENEWED_ON, RENEWED_EXPIRES_ON, null);

		// call under test
		dao.replaceTaskConsents(taskId, userId, hashes(executorOne, HASH_ONE, executorTwo, HASH_TWO), GRANTED_ON, EXPIRES_ON, null);

		List<String> ordered = executorsInOrder();
		assertEquals(List.of(consent(taskId, userId, ordered.get(0), GRANTED_ON, EXPIRES_ON, null),
				consent(taskId, userId, ordered.get(1), GRANTED_ON, EXPIRES_ON, null)), dao.list(taskId));
		assertEquals(List.of(consent(decoyTaskId, otherUserId, executorOne, RENEWED_ON, RENEWED_EXPIRES_ON, null)), dao.list(decoyTaskId));
	}

	@Test
	void testReplaceTaskConsentsWithEarlierConsents() {
		Long taskId = createTask();
		dao.replaceTaskConsents(taskId, userId, hashes(executorOne, HASH_ONE, executorTwo, HASH_TWO), GRANTED_ON, EXPIRES_ON, null);
		assertTrue(dao.setWarned(taskId, userId, executorOne));

		// call under test
		dao.replaceTaskConsents(taskId, userId, hashes(executorOne, HASH_TWO), RENEWED_ON, RENEWED_EXPIRES_ON, null);

		// The executor the task no longer names loses its consent, and the renewed consent may be warned of again
		assertEquals(List.of(consent(taskId, userId, executorOne, RENEWED_ON, RENEWED_EXPIRES_ON, null)), dao.list(taskId));
		assertEquals(Optional.empty(), dao.getUnexpired(taskId, userId, executorOne, HASH_ONE, GRANTED_ON));
		assertTrue(dao.setWarned(taskId, userId, executorOne));
	}

	@Test
	void testReplaceTaskConsentsWithDerivedConsentsFollowingTheirSource() {
		Long rootTaskId = createTask();
		Long derivedTaskId = createTask();
		Long derivedOfDerivedTaskId = createTask();
		Long decoyTaskId = createTask();
		dao.replaceTaskConsents(rootTaskId, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, null);
		dao.replaceTaskConsents(derivedTaskId, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, rootTaskId);
		dao.replaceTaskConsents(derivedOfDerivedTaskId, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, derivedTaskId);
		dao.replaceTaskConsents(decoyTaskId, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, null);

		// call under test
		dao.replaceTaskConsents(rootTaskId, userId, hashes(executorOne, HASH_ONE), RENEWED_ON, RENEWED_EXPIRES_ON, null);

		assertEquals(List.of(consent(rootTaskId, userId, executorOne, RENEWED_ON, RENEWED_EXPIRES_ON, null)), dao.list(rootTaskId));
		assertEquals(List.of(consent(derivedTaskId, userId, executorOne, GRANTED_ON, RENEWED_EXPIRES_ON, rootTaskId)), dao.list(derivedTaskId));
		assertEquals(List.of(consent(derivedOfDerivedTaskId, userId, executorOne, GRANTED_ON, RENEWED_EXPIRES_ON, derivedTaskId)),
				dao.list(derivedOfDerivedTaskId));
		assertEquals(List.of(consent(decoyTaskId, userId, executorOne, GRANTED_ON, EXPIRES_ON, null)), dao.list(decoyTaskId));
	}

	@Test
	void testGetUnexpired() {
		Long taskId = createTask();
		dao.replaceTaskConsents(taskId, userId, hashes(executorOne, HASH_ONE, executorTwo, HASH_TWO), GRANTED_ON, EXPIRES_ON, null);
		Date beforeExpiry = new Date(EXPIRES_ON.getTime() - 1);

		// call under test
		assertEquals(Optional.of(consent(taskId, userId, executorOne, GRANTED_ON, EXPIRES_ON, null)),
				dao.getUnexpired(taskId, userId, executorOne, HASH_ONE, beforeExpiry));
		// The policy's scopes changed since the consent
		assertEquals(Optional.empty(), dao.getUnexpired(taskId, userId, executorOne, HASH_TWO, beforeExpiry));
		assertEquals(Optional.empty(), dao.getUnexpired(taskId, userId, executorOne, HASH_ONE, EXPIRES_ON));
		assertEquals(Optional.empty(), dao.getUnexpired(taskId, otherUserId, executorOne, HASH_ONE, beforeExpiry));
		assertEquals(Optional.empty(), dao.getUnexpired(createTask(), userId, executorOne, HASH_ONE, beforeExpiry));
	}

	@Test
	void testDeleteWithDerived() {
		Long rootTaskId = createTask();
		Long derivedTaskId = createTask();
		Long derivedOfDerivedTaskId = createTask();
		Long decoyTaskId = createTask();
		dao.replaceTaskConsents(rootTaskId, userId, hashes(executorOne, HASH_ONE, executorTwo, HASH_TWO), GRANTED_ON, EXPIRES_ON, null);
		dao.replaceTaskConsents(derivedTaskId, userId, hashes(executorOne, HASH_ONE, executorTwo, HASH_TWO), GRANTED_ON, EXPIRES_ON, rootTaskId);
		dao.replaceTaskConsents(derivedOfDerivedTaskId, userId, hashes(executorTwo, HASH_TWO), GRANTED_ON, EXPIRES_ON, derivedTaskId);
		dao.replaceTaskConsents(decoyTaskId, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, null);

		// call under test
		Set<Long> revoked = dao.deleteWithDerived(rootTaskId);

		assertEquals(Set.of(rootTaskId, derivedTaskId, derivedOfDerivedTaskId), revoked);
		assertEquals(List.of(), dao.list(rootTaskId));
		assertEquals(List.of(), dao.list(derivedTaskId));
		assertEquals(List.of(), dao.list(derivedOfDerivedTaskId));
		assertEquals(List.of(consent(decoyTaskId, userId, executorOne, GRANTED_ON, EXPIRES_ON, null)), dao.list(decoyTaskId));
	}

	@Test
	void testDeleteWithDerivedWithConsentsDerivedFromEachOther() {
		Long taskOne = createTask();
		Long taskTwo = createTask();
		dao.replaceTaskConsents(taskOne, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, taskTwo);
		dao.replaceTaskConsents(taskTwo, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, taskOne);

		// call under test
		Set<Long> revoked = dao.deleteWithDerived(taskOne);

		assertEquals(Set.of(taskOne, taskTwo), revoked);
		assertEquals(List.of(), dao.list(taskOne));
		assertEquals(List.of(), dao.list(taskTwo));
	}

	@Test
	void testDeleteWithDerivedWithNoConsents() {
		Long taskId = createTask();

		// call under test
		assertEquals(Set.of(taskId), dao.deleteWithDerived(taskId));
	}

	@Test
	void testDeleteForPrincipalAndExecutor() {
		Long taskOne = createTask();
		Long taskTwo = createTask();
		Long otherUsersTask = createTask();
		dao.replaceTaskConsents(taskOne, userId, hashes(executorOne, HASH_ONE, executorTwo, HASH_TWO), GRANTED_ON, EXPIRES_ON, null);
		dao.replaceTaskConsents(taskTwo, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, taskOne);
		dao.replaceTaskConsents(otherUsersTask, otherUserId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, null);

		// call under test
		Set<Long> revoked = dao.deleteForPrincipalAndExecutor(userId, executorOne);

		assertEquals(Set.of(taskOne, taskTwo), revoked);
		assertEquals(List.of(consent(taskOne, userId, executorTwo, GRANTED_ON, EXPIRES_ON, null)), dao.list(taskOne));
		assertEquals(List.of(), dao.list(taskTwo));
		assertEquals(List.of(consent(otherUsersTask, otherUserId, executorOne, GRANTED_ON, EXPIRES_ON, null)), dao.list(otherUsersTask));
	}

	@Test
	void testDeleteForPrincipal() {
		Long taskOne = createTask();
		Long otherUsersTask = createTask();
		dao.replaceTaskConsents(taskOne, userId, hashes(executorOne, HASH_ONE, executorTwo, HASH_TWO), GRANTED_ON, EXPIRES_ON, null);
		dao.replaceTaskConsents(otherUsersTask, otherUserId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, null);

		// call under test
		dao.deleteForPrincipal(userId);

		assertEquals(List.of(), dao.list(taskOne));
		assertEquals(List.of(consent(otherUsersTask, otherUserId, executorOne, GRANTED_ON, EXPIRES_ON, null)), dao.list(otherUsersTask));
	}

	@Test
	void testGetConsentsToWarnAndSetWarned() {
		Date now = Date.from(Instant.parse("2030-12-01T00:00:00Z"));
		Date warnBy = Date.from(Instant.parse("2031-01-15T00:00:00Z"));
		Date soonest = Date.from(Instant.parse("2030-12-02T00:00:00Z"));
		Long dueSecond = createTask();
		Long dueFirst = createTask();
		Long notYetDue = createTask();
		Long expired = createTask();
		Long derived = createTask();
		Long warned = createTask();
		dao.replaceTaskConsents(dueSecond, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, null);
		dao.replaceTaskConsents(dueFirst, otherUserId, hashes(executorTwo, HASH_TWO), GRANTED_ON, soonest, null);
		dao.replaceTaskConsents(notYetDue, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, RENEWED_EXPIRES_ON, null);
		dao.replaceTaskConsents(expired, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, now, null);
		dao.replaceTaskConsents(derived, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, dueSecond);
		dao.replaceTaskConsents(warned, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, null);
		assertTrue(dao.setWarned(warned, userId, executorOne));

		// call under test
		List<TaskExecutorConsent> toWarn = dao.getConsentsToWarn(now, warnBy, 10L);

		// Soonest first; neither a consent outside the window, nor a derived one, nor one already warned of
		assertEquals(List.of(consent(dueFirst, otherUserId, executorTwo, GRANTED_ON, soonest, null),
				consent(dueSecond, userId, executorOne, GRANTED_ON, EXPIRES_ON, null)), toWarn);
		assertEquals(List.of(consent(dueFirst, otherUserId, executorTwo, GRANTED_ON, soonest, null)), dao.getConsentsToWarn(now, warnBy, 1L));

		// call under test
		assertTrue(dao.setWarned(dueFirst, otherUserId, executorTwo));
		assertFalse(dao.setWarned(dueFirst, otherUserId, executorTwo));

		assertEquals(List.of(consent(dueSecond, userId, executorOne, GRANTED_ON, EXPIRES_ON, null)), dao.getConsentsToWarn(now, warnBy, 10L));
	}

	@Test
	void testSetWarnedWithNoConsent() {
		// call under test
		assertFalse(dao.setWarned(createTask(), userId, executorOne));
	}

	@Test
	void testDeleteTaskWithConsents() {
		Long sourceTaskId = createTask();
		Long derivedTaskId = createTask();
		dao.replaceTaskConsents(sourceTaskId, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, null);
		dao.replaceTaskConsents(derivedTaskId, userId, hashes(executorOne, HASH_ONE), GRANTED_ON, EXPIRES_ON, sourceTaskId);

		// call under test
		curationTaskDao.deleteCurationTask(sourceTaskId);

		// The task's consents, and those derived from them, go with it
		assertEquals(List.of(), dao.list(sourceTaskId));
		assertEquals(List.of(), dao.list(derivedTaskId));
	}

	@Test
	void testDeleteExecutorWithConsents() {
		Long taskId = createTask();
		dao.replaceTaskConsents(taskId, userId, hashes(executorOne, HASH_ONE, executorTwo, HASH_TWO), GRANTED_ON, EXPIRES_ON, null);

		// call under test
		taskExecutorDao.delete(executorTwo);

		assertEquals(List.of(consent(taskId, userId, executorOne, GRANTED_ON, EXPIRES_ON, null)), dao.list(taskId));
	}
}
