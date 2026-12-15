package org.sagebionetworks.repo.manager.curation;

import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.sagebionetworks.repo.manager.AccessControlListManager;
import org.sagebionetworks.repo.manager.AuthorizationManager;
import org.sagebionetworks.repo.manager.EntityManager;
import org.sagebionetworks.repo.manager.MessageManager;
import org.sagebionetworks.repo.model.ACCESS_TYPE;
import org.sagebionetworks.repo.model.AuthorizationConstants.BOOTSTRAP_PRINCIPAL;
import org.sagebionetworks.repo.model.AuthorizationUtils;
import org.sagebionetworks.repo.model.EntityType;
import org.sagebionetworks.repo.model.NextPageToken;
import org.sagebionetworks.repo.model.ObjectType;
import org.sagebionetworks.repo.model.UnauthorizedException;
import org.sagebionetworks.repo.model.UserGroupDAO;
import org.sagebionetworks.repo.model.UserInfo;
import org.sagebionetworks.repo.model.curation.CurationTask;
import org.sagebionetworks.repo.model.curation.CurationTaskProperties;
import org.sagebionetworks.repo.model.curation.DueDateFilter;
import org.sagebionetworks.repo.model.curation.ListCurationTaskRequest;
import org.sagebionetworks.repo.model.curation.ListCurationTaskResponse;
import org.sagebionetworks.repo.model.curation.TaskBundle;
import org.sagebionetworks.repo.model.curation.TaskStatus;
import org.sagebionetworks.repo.model.curation.execution.ExternalExecutionTaskProperties;
import org.sagebionetworks.repo.model.curation.execution.NextTaskTemplate;
import org.sagebionetworks.repo.model.curation.execution.RecordSetGenerationExecutionProperties;
import org.sagebionetworks.repo.model.curation.execution.SampleSheetGenerationExecutionProperties;
import org.sagebionetworks.repo.model.curation.execution.TaskExecutorConsent;
import org.sagebionetworks.repo.model.curation.execution.TaskExecutorRegistration;
import org.sagebionetworks.repo.model.curation.execution.TaskRun;
import org.sagebionetworks.repo.model.curation.execution.TaskRunState;
import org.sagebionetworks.repo.model.curation.execution.UploadTaskProperties;
import org.sagebionetworks.repo.model.curation.metadata.FileBasedMetadataTaskProperties;
import org.sagebionetworks.repo.model.curation.metadata.GridSupportedTaskProperties;
import org.sagebionetworks.repo.model.curation.metadata.RecordBasedMetadataTaskProperties;
import org.sagebionetworks.repo.model.dbo.curation.CurationTaskDao;
import org.sagebionetworks.repo.model.dbo.curation.TaskExecutorDao;
import org.sagebionetworks.repo.model.dbo.curation.TaskRunDao;
import org.sagebionetworks.repo.model.grid.AuthorizationMode;
import org.sagebionetworks.repo.model.jdo.KeyFactory;
import org.sagebionetworks.repo.transactions.WriteTransaction;
import org.sagebionetworks.repo.web.NotFoundException;
import org.sagebionetworks.util.ValidateArgument;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class CurationTaskManagerImpl implements CurationTaskManager {

    static final int MAX_DELEGATED_EXECUTORS = 10;

    private final CurationTaskDao curationTaskDao;
    private final AuthorizationManager authorizationManager;
    private final AccessControlListManager aclManager;
    private final EntityManager entityManager;
    private final UserGroupDAO userGroupDao;
    private final TaskExecutorDao taskExecutorDao;
    private final TaskExecutorConsentManager taskExecutorConsentManager;
    private final TaskRunDao taskRunDao;
    private final MessageManager messageManager;

    @Autowired
    public CurationTaskManagerImpl(CurationTaskDao curationTaskDao, AuthorizationManager authorizationManager,
            AccessControlListManager aclManager, EntityManager entityManager, UserGroupDAO userGroupDao,
            TaskExecutorDao taskExecutorDao, TaskExecutorConsentManager taskExecutorConsentManager, TaskRunDao taskRunDao,
            MessageManager messageManager) {
        this.curationTaskDao = curationTaskDao;
        this.authorizationManager = authorizationManager;
        this.aclManager = aclManager;
        this.entityManager = entityManager;
        this.userGroupDao = userGroupDao;
        this.taskExecutorDao = taskExecutorDao;
        this.taskExecutorConsentManager = taskExecutorConsentManager;
        this.taskRunDao = taskRunDao;
        this.messageManager = messageManager;
    }

    @Override
    @WriteTransaction
    public CurationTask createCurationTask(UserInfo userInfo, CurationTask curationTask) {
        List<TaskExecutorRegistration> executors = validateAndGetExecutors(userInfo, curationTask);

        authorizationManager.canAccess(userInfo, curationTask.getProjectId(), ObjectType.ENTITY, ACCESS_TYPE.CREATE).checkAuthorizationOrElseThrow();

        TaskExecutorConsent source = getRunConsentForSave(userInfo, null, executors);
        CurationTask created = curationTaskDao.createCurationTask(userInfo.getId(), curationTask);
        if (!executors.isEmpty()) {
            taskExecutorConsentManager.grant(created.getTaskId(), userInfo.getId(), executors, source);
        }
        return created;
    }

    @Override
    public CurationTask getCurationTask(UserInfo userInfo, Long taskId) {
        CurationTask task = curationTaskDao.getCurationTask(taskId).orElseThrow(() -> new NotFoundException("Task not found: " + taskId));

        authorizationManager.canAccess(userInfo, task.getProjectId(), ObjectType.ENTITY, ACCESS_TYPE.READ).checkAuthorizationOrElseThrow();

        return task;
    }

    @Override
    @WriteTransaction
    public CurationTask updateCurationTask(UserInfo userInfo, CurationTask toUpdate) {
        List<TaskExecutorRegistration> executors = validateAndGetExecutors(userInfo, toUpdate);
        ValidateArgument.required(toUpdate.getTaskId(), "taskId");

        CurationTask existing = getCurationTask(userInfo, toUpdate.getTaskId());

        if (!existing.getProjectId().equals(toUpdate.getProjectId())) {
            throw new IllegalArgumentException("The project for a MetadataTask cannot be changed.");
        }

        authorizationManager.canAccess(userInfo, existing.getProjectId(), ObjectType.ENTITY, ACCESS_TYPE.UPDATE).checkAuthorizationOrElseThrow();

        AuthorizationMode oldMode = getSuggestedAuthorizationMode(existing.getTaskProperties());
        AuthorizationMode newMode = getSuggestedAuthorizationMode(toUpdate.getTaskProperties());

        if (hasAuthorizationModeChanged(oldMode, newMode)) {
            curationTaskDao.clearActiveSessionId(toUpdate.getTaskId());
        }

        TaskExecutorConsent source = getRunConsentForSave(userInfo, toUpdate.getTaskId(), executors);
        CurationTask updated = curationTaskDao.updateCurationTask(userInfo.getId(), toUpdate);
        if (executors.isEmpty()) {
            // A task that no longer names an executor keeps none of its consents
            taskExecutorConsentManager.revokeTask(toUpdate.getTaskId());
        } else {
            taskExecutorConsentManager.grant(toUpdate.getTaskId(), userInfo.getId(), executors, source);
        }
        return updated;
    }

    @Override
    @WriteTransaction
    public void deleteCurationTask(UserInfo userInfo, Long taskId) {
        CurationTask existing = getCurationTask(userInfo, taskId);

        authorizationManager.canAccess(userInfo, existing.getProjectId(), ObjectType.ENTITY, ACCESS_TYPE.DELETE).checkAuthorizationOrElseThrow();

        curationTaskDao.deleteCurationTask(taskId);
    }

    @Override
    public ListCurationTaskResponse getCurationTasks(UserInfo userInfo, ListCurationTaskRequest request) {
        NextPageToken token = new NextPageToken(request.getNextPageToken());

        ValidateArgument.requirement(
                !(Boolean.TRUE.equals(request.getAssignedToMe()) && request.getAssigneeIds() != null),
                "Cannot specify both 'assignedToMe' and 'assigneeIds'.");

        List<Long> assigneeIds;
        if (Boolean.TRUE.equals(request.getAssignedToMe())) {
            assigneeIds = new ArrayList<>(userInfo.getGroups());
        } else if (request.getAssigneeIds() != null) {
            assigneeIds = request.getAssigneeIds().stream().map(Long::parseLong).collect(Collectors.toList());
        } else {
            assigneeIds = null;
        }

        Date dueDateStart = null;
        Date dueDateEnd = null;
        boolean includeUnsetDueDate = false;
        DueDateFilter dueDateFilter = request.getDueDate();
        if (dueDateFilter != null) {
            dueDateStart = dueDateFilter.getStart();
            dueDateEnd = dueDateFilter.getEnd();
            includeUnsetDueDate = Boolean.TRUE.equals(dueDateFilter.getIncludeUnset());
            ValidateArgument.requirement(
                    dueDateStart != null || dueDateEnd != null || includeUnsetDueDate,
                    "'dueDate' filter must specify at least one of: start, end, or includeUnset.");
            ValidateArgument.requirement(
                    dueDateStart == null || dueDateEnd == null || !dueDateStart.after(dueDateEnd),
                    "'dueDate.start' must not be after 'dueDate.end'.");
        }

        List<Long> accessibleProjectIds;

        if (request.getProjectId() != null) {
            authorizationManager.canAccess(userInfo, request.getProjectId(), ObjectType.ENTITY, ACCESS_TYPE.READ)
                    .checkAuthorizationOrElseThrow();
            accessibleProjectIds = List.of(KeyFactory.stringToKey(request.getProjectId()));
        } else {
            Set<Long> allTaskProjectIds = curationTaskDao.getDistinctProjectIds();
            if (allTaskProjectIds.isEmpty()) {
                return new ListCurationTaskResponse().setPage(List.of()).setBundlePage(List.of());
            }
            accessibleProjectIds = new ArrayList<>(
                    aclManager.getAccessibleBenefactors(userInfo, ObjectType.ENTITY, allTaskProjectIds, ACCESS_TYPE.READ));
            if (accessibleProjectIds.isEmpty()) {
                return new ListCurationTaskResponse().setPage(List.of()).setBundlePage(List.of());
            }
        }

        List<TaskBundle> bundles = curationTaskDao.getCurationTaskBundles(
                accessibleProjectIds, assigneeIds, request.getStateFilter(),
                request.getTaskIds(), dueDateStart, dueDateEnd, includeUnsetDueDate,
                token.getLimitForQuery(), token.getOffset());

        List<CurationTask> tasks = bundles.stream().map(TaskBundle::getTask).collect(Collectors.toList());

        ListCurationTaskResponse response = new ListCurationTaskResponse();
        response.setPage(tasks);
        response.setBundlePage(bundles);
        response.setNextPageToken(token.getNextPageTokenForCurrentResults(tasks));
        return response;
    }


    @Override
    public TaskStatus getTaskStatus(UserInfo userInfo, Long taskId) {
        CurationTask task = curationTaskDao.getCurationTask(taskId)
                .orElseThrow(() -> new NotFoundException("Task not found: " + taskId));

        authorizationManager.canAccess(userInfo, task.getProjectId(), ObjectType.ENTITY, ACCESS_TYPE.READ)
                .checkAuthorizationOrElseThrow();

        return curationTaskDao.getTaskStatus(taskId);
    }

	@Override
    public void validateUpdateTaskStatus(UserInfo userInfo, CurationTask task) {
        ValidateArgument.required(userInfo, "userInfo");
        ValidateArgument.required(task, "task");

        boolean hasUpdateAccess = authorizationManager
                .canAccess(userInfo, task.getProjectId(), ObjectType.ENTITY, ACCESS_TYPE.UPDATE)
                .isAuthorized();

        boolean isAssignee = task.getAssigneePrincipalId() != null
                && isAuthorizedAssignee(userInfo, Long.parseLong(task.getAssigneePrincipalId()));

        if (!hasUpdateAccess && !isAssignee) {
            throw new UnauthorizedException("You must have UPDATE access on the project or be an assignee of the task.");
        }
    }

	@Override
    @WriteTransaction
    public TaskStatus updateTaskStatus(UserInfo userInfo, Long taskId, TaskStatus statusUpdate) {
        ValidateArgument.required(statusUpdate, "statusUpdate");
        ValidateArgument.required(statusUpdate.getState(), "state");
        ValidateArgument.required(statusUpdate.getEtag(), "etag");

        CurationTask task = curationTaskDao.getCurationTask(taskId)
                .orElseThrow(() -> new NotFoundException("Task not found: " + taskId));

        validateUpdateTaskStatus(userInfo, task);

        return curationTaskDao.updateTaskStatus(userInfo.getId(), taskId, statusUpdate);
    }

    private boolean isAuthorizedAssignee(UserInfo user, Long assigneeId) {
        return AuthorizationUtils.isUserCreatorOrAdmin(user, assigneeId.toString())
                || user.getGroups().contains(assigneeId);
    }

    /**
     * Returns true if the suggestedAuthorizationMode changed between the old and new values.
     */
    boolean hasAuthorizationModeChanged(AuthorizationMode oldMode, AuthorizationMode newMode) {
        return !Objects.equals(oldMode, newMode);
    }

    /**
     * Returns the suggestedAuthorizationMode from the given task properties, or null if not set or not applicable.
     */
    private static AuthorizationMode getSuggestedAuthorizationMode(CurationTaskProperties properties) {
        if (properties instanceof GridSupportedTaskProperties) {
            return ((GridSupportedTaskProperties) properties).getSuggestedAuthorizationMode();
        }
        return null;
    }

    /**
     * @return the executors the task names, for which saving the task records the run-as user's consent
     */
    private List<TaskExecutorRegistration> validateAndGetExecutors(UserInfo userInfo, CurationTask task) {
        ValidateArgument.required(task, "MetadataTask");
        ValidateArgument.required(task.getProjectId(), "projectId");
        ValidateArgument.required(task.getDataType(), "dataType");
        ValidateArgument.required(task.getTaskProperties(), "taskProperties");

        validateRequestReferences(task);

        List<TaskExecutorRegistration> executors = new ArrayList<>();
        if (task.getTaskProperties() instanceof FileBasedMetadataTaskProperties) {
            FileBasedMetadataTaskProperties fileBasedMetadataTaskProperties = (FileBasedMetadataTaskProperties) task.getTaskProperties();
            ValidateArgument.required(fileBasedMetadataTaskProperties.getFileViewId(), "fileViewId");
            ValidateArgument.required(fileBasedMetadataTaskProperties.getUploadFolderId(), "uploadFolderId");

            EntityType typeOfSpecifiedView = entityManager.getEntityType(userInfo, fileBasedMetadataTaskProperties.getFileViewId());
            ValidateArgument.requirement(EntityType.entityview.equals(typeOfSpecifiedView), "The fileViewId must be an EntityView.");

            EntityType typeOfSpecifiedFolder = entityManager.getEntityType(userInfo, fileBasedMetadataTaskProperties.getUploadFolderId());
            ValidateArgument.requirement(EntityType.folder.equals(typeOfSpecifiedFolder) || EntityType.project.equals(typeOfSpecifiedFolder),
                    "The uploadFolderId must be a Folder or Project.");
        } else if (task.getTaskProperties() instanceof RecordBasedMetadataTaskProperties) {
            RecordBasedMetadataTaskProperties recordBasedMetadataTaskProperties = (RecordBasedMetadataTaskProperties) task.getTaskProperties();
            ValidateArgument.required(recordBasedMetadataTaskProperties.getRecordSetId(), "recordSetId");

            EntityType typeOfSpecifiedRecordSet = entityManager.getEntityType(userInfo, recordBasedMetadataTaskProperties.getRecordSetId());
            ValidateArgument.requirement(EntityType.recordset.equals(typeOfSpecifiedRecordSet), "The recordSetId must be a RecordSet.");
        } else if (task.getTaskProperties() instanceof SampleSheetGenerationExecutionProperties) {
            SampleSheetGenerationExecutionProperties sampleSheetProperties = (SampleSheetGenerationExecutionProperties) task.getTaskProperties();
            ValidateArgument.required(sampleSheetProperties.getInputTaskId(), "inputTaskId");
            ValidateArgument.required(sampleSheetProperties.getDestinationTaskId(), "destinationTaskId");

            // The input task must supply the source FileView and the destination task must receive the
            // generated RecordSet. Both referenced tasks must be of the expected type and belong to the
            // same project as the generation task.
            validateReferencedTask(sampleSheetProperties.getInputTaskId(), "inputTaskId",
                    FileBasedMetadataTaskProperties.class, task.getProjectId());
            validateReferencedTask(sampleSheetProperties.getDestinationTaskId(), "destinationTaskId",
                    RecordBasedMetadataTaskProperties.class, task.getProjectId());
        } else if (task.getTaskProperties() instanceof RecordSetGenerationExecutionProperties recordSetProperties) {
            ValidateArgument.required(recordSetProperties.getFolderId(), "folderId");
            ValidateArgument.required(recordSetProperties.getInstructions(), "instructions");
            ValidateArgument.required(recordSetProperties.getDestinationTaskId(), "destinationTaskId");

            // The input is a raw Folder synID (not a task reference); the destination task must receive
            // the generated RecordSet and belong to the same project as the generation task.
            EntityType typeOfSpecifiedFolder = entityManager.getEntityType(userInfo, recordSetProperties.getFolderId());
            ValidateArgument.requirement(EntityType.folder.equals(typeOfSpecifiedFolder),
                    "The folderId must be a Folder.");

            validateReferencedTask(recordSetProperties.getDestinationTaskId(), "destinationTaskId",
                    RecordBasedMetadataTaskProperties.class, task.getProjectId());
        } else if (task.getTaskProperties() instanceof UploadTaskProperties uploadProperties) {
            ValidateArgument.required(uploadProperties.getSourceId(), "sourceId");
            ValidateArgument.required(uploadProperties.getDataFolderId(), "dataFolderId");
            ValidateArgument.required(uploadProperties.getSubmissionsFolderId(), "submissionsFolderId");
            ValidateArgument.required(uploadProperties.getReportFolderId(), "reportFolderId");
            ValidateArgument.required(uploadProperties.getSidecarSchemaId(), "sidecarSchemaId");
            validateRunAs(userInfo, uploadProperties.getRunAsPrincipalId());
            validateErrorContact(userInfo, uploadProperties.getOnErrorNotifyPrincipalId(), "onErrorNotifyPrincipalId");
            validateHeartbeatSeconds(uploadProperties.getHeartbeatSeconds(), "heartbeatSeconds");
            validateFolder(userInfo, uploadProperties.getDataFolderId(), "dataFolderId");
            validateFolder(userInfo, uploadProperties.getSubmissionsFolderId(), "submissionsFolderId");
            validateFolder(userInfo, uploadProperties.getReportFolderId(), "reportFolderId");
            executors.add(getExecutorSupporting(uploadProperties.getExecutorId(), "executorId", UploadTaskProperties.class));

            NextTaskTemplate template = uploadProperties.getNextTaskTemplate();
            if (template != null) {
                ValidateArgument.required(template.getDataType(), "nextTaskTemplate.dataType");
                // Each batch gets its own next task, which an existing dataType would skip
                ValidateArgument.requirement(template.getDataType().contains(TaskRunManager.BATCH_ID_VARIABLE),
                        "nextTaskTemplate.dataType must contain " + TaskRunManager.BATCH_ID_VARIABLE + ".");
                validatePrincipalExists(template.getAssigneePrincipalId(), "nextTaskTemplate.assigneePrincipalId");
                validateErrorContact(userInfo, template.getOnErrorNotifyPrincipalId(), "nextTaskTemplate.onErrorNotifyPrincipalId");
                validateHeartbeatSeconds(template.getHeartbeatSeconds(), "nextTaskTemplate.heartbeatSeconds");
                executors.add(getExecutorSupporting(template.getExecutorId(), "nextTaskTemplate.executorId",
                        ExternalExecutionTaskProperties.class));
            }
        } else if (task.getTaskProperties() instanceof ExternalExecutionTaskProperties externalProperties) {
            validateRunAs(userInfo, externalProperties.getRunAsPrincipalId());
            validateErrorContact(userInfo, externalProperties.getOnErrorNotifyPrincipalId(), "onErrorNotifyPrincipalId");
            validateHeartbeatSeconds(externalProperties.getHeartbeatSeconds(), "heartbeatSeconds");
            if (externalProperties.getInputTaskId() != null) {
                validateReferencedTask(externalProperties.getInputTaskId(), "inputTaskId", UploadTaskProperties.class, task.getProjectId());
            }
            executors.add(getExecutorSupporting(externalProperties.getExecutorId(), "executorId",
                    ExternalExecutionTaskProperties.class));
            executors.addAll(getDelegatedExecutors(externalProperties.getDelegatedExecutorIds()));
        } else {
            throw new IllegalArgumentException("Unknown CurationTaskProperties concreteType: " + task.getTaskProperties().getConcreteType());
        }
        return executors;
    }

    /**
     * The executor acts as the run-as user, so only that user may name themselves; an administrator cannot do it for
     * them. A run's access token of that user may save the task too, under {@link #getRunConsentForSave}.
     */
    private void validateRunAs(UserInfo userInfo, Long runAsPrincipalId) {
        ValidateArgument.required(runAsPrincipalId, "runAsPrincipalId");
        if (!runAsPrincipalId.equals(userInfo.getId())) {
            throw new UnauthorizedException("Only the user named by runAsPrincipalId may save this task.");
        }
    }

    /**
     * Saving a task with the run-as user's own credentials records their consent. An executor acting as the user with
     * a run's access token gives no consent of its own: it may save a task only for the executors the user consented
     * to for the run's task, and the consents the save records derive from that task's.
     *
     * @param taskId    the ID of the task being saved, or null for a new task
     * @param executors the executors the saved task names
     * @return the run's task's consent that the save's consents derive from, or null when the caller gives consent with
     *         their own credentials, or the task names no executor
     * @throws UnauthorizedException if a run's access token saves its own task, or the run is not active, or its task
     *                               has no live consent of the user to its executor or to one the saved task names, or
     *                               the saved task names an executor that is neither the run's executor nor one of its
     *                               task's delegatedExecutorIds
     */
    private TaskExecutorConsent getRunConsentForSave(UserInfo userInfo, Long taskId, List<TaskExecutorRegistration> executors) {
        if (!TaskRunManager.isActingForClient(userInfo) || executors.isEmpty()) {
            return null;
        }
        Long runId = userInfo.getContext().getTaskRunId();
        TaskRun run = runId == null ? null : taskRunDao.get(runId).orElse(null);
        if (run == null || !run.getTaskId().equals(userInfo.getContext().getTaskId()) || !userInfo.getId().toString().equals(run.getRunAs())
                || TaskRunState.COMPLETED == run.getState()) {
            throw new UnauthorizedException("A run's access token may save a task only while its run is active.");
        }
        Long runTaskId = run.getTaskId();
        // A task whose consents derived from its own would have none that the user gave
        if (runTaskId.equals(taskId)) {
            throw new UnauthorizedException("A run's access token cannot save its own task.");
        }
        TaskExecutorConsent consent = taskExecutorConsentManager.getLiveConsent(runTaskId, userInfo.getId(), run.getExecutorId())
                .orElseThrow(() -> new UnauthorizedException("The run's task has no live consent of the run-as user to its executor."));
        Set<String> delegated = getDelegatedExecutorIds(curationTaskDao.getCurationTask(runTaskId)
                .orElseThrow(() -> new NotFoundException("Task not found: " + runTaskId)));
        for (TaskExecutorRegistration executor : executors) {
            String executorId = executor.getExecutorId();
            if (!executorId.equals(run.getExecutorId()) && !delegated.contains(executorId)) {
                throw new UnauthorizedException(String.format(
                        "The executor '%s' is neither the run's executor nor one of its task's delegatedExecutorIds.", executorId));
            }
            // Each consent the save records derives from the run's task's consent to the same executor
            if (taskExecutorConsentManager.getLiveConsent(runTaskId, userInfo.getId(), executorId).isEmpty()) {
                throw new UnauthorizedException(String.format("The run's task has no live consent of the run-as user to the executor '%s'.", executorId));
            }
        }
        return consent;
    }

    private static Set<String> getDelegatedExecutorIds(CurationTask task) {
        if (task.getTaskProperties() instanceof ExternalExecutionTaskProperties external && external.getDelegatedExecutorIds() != null) {
            return new HashSet<>(external.getDelegatedExecutorIds());
        }
        return Set.of();
    }

    /**
     * The run-as user sends a run's notices, so a principal they may not message would never receive one, and a
     * bootstrap group such as all users is never an error contact.
     *
     * @param runAs the run-as user, who saves the task
     */
    private void validateErrorContact(UserInfo runAs, String principalId, String fieldName) {
        if (principalId == null) {
            return;
        }
        validatePrincipalExists(principalId, fieldName);
        ValidateArgument.requirement(!BOOTSTRAP_PRINCIPAL.isBootstrapPrincipalId(Long.parseLong(principalId)),
                String.format("The %s '%s' is a bootstrap principal.", fieldName, principalId));
        ValidateArgument.requirement(messageManager.canMessage(runAs, principalId),
                String.format("The run-as user may not message the %s '%s'.", fieldName, principalId));
    }

    /**
     * A null heartbeatSeconds is the default.
     */
    private static void validateHeartbeatSeconds(Long heartbeatSeconds, String fieldName) {
        ValidateArgument.requirement(heartbeatSeconds == null
                || (heartbeatSeconds >= TaskRunManager.MIN_HEARTBEAT_SECONDS && heartbeatSeconds <= TaskRunManager.MAX_HEARTBEAT_SECONDS),
                fieldName + " must be from " + TaskRunManager.MIN_HEARTBEAT_SECONDS + " to " + TaskRunManager.MAX_HEARTBEAT_SECONDS + ".");
    }

    private void validateFolder(UserInfo userInfo, String folderId, String fieldName) {
        ValidateArgument.requirement(EntityType.folder.equals(entityManager.getEntityType(userInfo, folderId)),
                "The " + fieldName + " must be a Folder.");
    }

    private TaskExecutorRegistration getExecutorSupporting(String executorId, String fieldName,
            Class<? extends CurationTaskProperties> propertiesType) {
        TaskExecutorRegistration executor = getExecutor(executorId, fieldName);
        ValidateArgument.requirement(executor.getSupportedTaskProperties().contains(propertiesType.getName()),
                String.format("The executor '%s' does not support %s.", executorId, propertiesType.getSimpleName()));
        return executor;
    }

    private TaskExecutorRegistration getExecutor(String executorId, String fieldName) {
        ValidateArgument.required(executorId, fieldName);
        return taskExecutorDao.get(executorId).orElseThrow(
                () -> new IllegalArgumentException(String.format("The %s '%s' does not exist.", fieldName, executorId)));
    }

    /**
     * A delegated executor runs the tasks that this task's runs save, of any type it supports.
     *
     * @param delegatedExecutorIds the IDs, or null for none
     */
    private List<TaskExecutorRegistration> getDelegatedExecutors(List<String> delegatedExecutorIds) {
        if (delegatedExecutorIds == null) {
            return List.of();
        }
        Set<String> unique = new LinkedHashSet<>(delegatedExecutorIds);
        ValidateArgument.requirement(unique.size() <= MAX_DELEGATED_EXECUTORS,
                "delegatedExecutorIds may name at most " + MAX_DELEGATED_EXECUTORS + " executors.");
        List<TaskExecutorRegistration> executors = new ArrayList<>();
        for (String executorId : unique) {
            executors.add(getExecutor(executorId, "delegatedExecutorIds"));
        }
        return executors;
    }

    /**
     * Validates the identifiers a request points at outside of its own payload. Each reference is
     * checked here so that a bad identifier is reported as a client error rather than surfacing as
     * a foreign key violation from the database.
     */
    private void validateRequestReferences(CurationTask task) {
        validatePrincipalExists(task.getAssigneePrincipalId(), "assigneePrincipalId");
    }

    /**
     * Validates that the given principal, when supplied, identifies an existing user or team.
     */
    private void validatePrincipalExists(String principalId, String fieldName) {
        if (principalId == null) {
            return;
        }
        if (!userGroupDao.doesIdExist(Long.parseLong(principalId))) {
            throw new IllegalArgumentException(String.format("The %s '%s' does not exist.", fieldName, principalId));
        }
    }

    /**
     * Validates that a referenced task exists, carries task properties of the expected type, and
     * belongs to the same project as the generation task.
     */
    private void validateReferencedTask(Long referencedTaskId, String fieldName,
            Class<? extends CurationTaskProperties> expectedType, String projectId) {
        CurationTask referencedTask = curationTaskDao.getCurationTask(referencedTaskId)
                .orElseThrow(() -> new IllegalArgumentException("The " + fieldName + " task does not exist: " + referencedTaskId));
        ValidateArgument.requirement(expectedType.isInstance(referencedTask.getTaskProperties()),
                "The " + fieldName + " must reference a task with " + expectedType.getSimpleName() + ".");
        ValidateArgument.requirement(projectId.equals(referencedTask.getProjectId()),
                "The " + fieldName + " must reference a task in the same project.");
    }
}
