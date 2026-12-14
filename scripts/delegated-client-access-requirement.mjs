import crypto from 'node:crypto'
import { capture, api, storyUrl, users } from '/home/ec2-user/.claude/skills/capture/scripts/capture.mjs'
import { FEATURES, GET, M, S, open, repos, state } from './rapid-local.mjs'

const LOGIN_COOKIE = 'org.sagebionetworks.security.user.login.token'
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')
const { act, dataManager } = users()
const dm = { token: dataManager.accessToken }
const clientId = state.executors.intake.oauthClientId

/** Uploads a small CSV to the storage location in one part of a multipart upload, and returns its file handle's ID. */
async function uploadCsv(storageLocationId) {
  const content = Buffer.from('specimen,assay\nS1,rnaseq\n')
  const md5 = crypto.createHash('md5').update(content).digest('hex')
  const { uploadId } = await api('POST', '/file/v1/file/multipart?forceRestart=true', {
    ...dm,
    body: {
      concreteType: 'org.sagebionetworks.repo.model.file.MultipartUploadRequest',
      fileName: 'data.csv', contentType: 'text/csv', contentMD5Hex: md5,
      fileSizeBytes: content.length, partSizeBytes: 5 * 1024 * 1024, storageLocationId,
    },
  })
  const { partPresignedUrls: [part] } = await api('POST', `/file/v1/file/multipart/${uploadId}/presigned/url/batch`, {
    ...dm, body: { uploadId, partNumbers: [1] },
  })
  const put = await fetch(part.uploadPresignedUrl, { method: 'PUT', headers: part.signedHeaders, body: content })
  if (!put.ok) throw new Error(`the part upload answered ${put.status}`)
  await api('PUT', `/file/v1/file/multipart/${uploadId}/add/1?partMD5Hex=${md5}`, dm)
  return (await api('PUT', `/file/v1/file/multipart/${uploadId}/complete`, dm)).resultFileHandleId
}

// The data manager's own project, folder and file, in storage that serves its files only through their entities. ACT
// may read the project, so the wizard shows the folder's name.
const project = await api('POST', '/repo/v1/entity', {
  ...dm, body: { concreteType: 'org.sagebionetworks.repo.model.Project', name: `Delegated-client AR capture ${stamp}` },
})
const acl = await api('GET', `/repo/v1/entity/${project.id}/acl`, dm)
acl.resourceAccess.push({ principalId: Number(act.userId), accessType: ['READ'] })
await api('PUT', `/repo/v1/entity/${project.id}/acl`, { ...dm, body: acl })
const folder = await api('POST', '/repo/v1/entity', {
  ...dm, body: { concreteType: 'org.sagebionetworks.repo.model.Folder', name: 'data', parentId: project.id },
})
const storage = await api('POST', '/repo/v1/storageLocation', {
  ...dm,
  body: { concreteType: 'org.sagebionetworks.repo.model.project.S3StorageLocationSetting', uploadType: 'S3', requireEntityAuthorization: true },
})
const fileHandleId = await uploadCsv(storage.storageLocationId)
const file = await api('POST', '/repo/v1/entity', {
  ...dm, body: { concreteType: 'org.sagebionetworks.repo.model.FileEntity', name: 'data.csv', parentId: folder.id, dataFileHandleId: fileHandleId },
})

await capture(
  {
    slug: 'delegated-client-access-requirement',
    order: 120,
    title: 'An access requirement restricted to delegated OAuth clients',
    summary: `ACT creates, in the access requirement wizard, a controlled access requirement on the data manager's folder ${folder.id} whose data may be downloaded only through the OAuth client ${clientId} (the rapid-intake executor's). After ACT approves the data manager, the data manager's own session is still refused the folder's file ${file.id}, through the entity and by its file handle, and the download cart tells them to download through client ${clientId}.`,
    proves: [`${M}#3618`, `${S}#5977`],
    role: 'act',
    features: FEATURES,
    repos,
  },
  async ({ page, context, step, terminal }) => {
    let accessRequirementId
    page.on('response', async r => {
      if (r.request().method() === 'POST' && /\/repo\/v1\/accessRequirement$/.test(r.url()) && r.ok()) accessRequirementId = (await r.json()).id
    })
    const dialog = page.getByRole('dialog')

    await step(`The wizard's first step: the data manager's folder ${folder.id} as the only resource, a name, and the Controlled type`, async () => {
      await open(page, storyUrl('governance-createorupdateaccessrequirementwizard--create-entity-ar'))
      // The story's subject is an object, which Storybook's URL args cannot set, so the folder replaces it here
      await page.locator('#synIDs').fill(folder.id, { timeout: 60_000 })
      await page.getByRole('button', { name: 'Add Entities' }).click()
      await dialog.getByRole('row', { name: /syn12714410/ }).getByRole('checkbox').check()
      await dialog.getByRole('button', { name: /Mark for Removal/i }).click()
      await dialog.getByRole('row', { name: /syn12714410/ }).waitFor({ state: 'detached' })
      await dialog.getByRole('row', { name: new RegExp(`data.*${folder.id}.*Folder`) }).waitFor()
      await dialog.getByRole('textbox', { name: /^Name/ }).fill(`Download only through rapid-intake (${stamp})`)
      if (!(await dialog.getByRole('radio', { name: /^Controlled/ }).isChecked())) throw new Error('the Controlled type is not selected')
    })

    await step(`Its accessor requirements: data may be downloaded only through the OAuth client ${clientId}`, async () => {
      await dialog.getByRole('button', { name: 'Save & Continue' }).click()
      const clients = dialog.getByRole('combobox', { name: 'Data may be downloaded only through these OAuth clients' })
      await clients.fill(clientId, { timeout: 30_000 })
      await clients.press('Enter')
      await dialog.getByRole('button', { name: clientId }).waitFor()
      await clients.scrollIntoViewIfNeeded()
    })

    await step("The wizard's last step, the access requirement's permissions, after Save & Continue saved its fields", async () => {
      const saved = page.waitForResponse(r => r.request().method() === 'PUT' && /\/repo\/v1\/accessRequirement\/\d+$/.test(r.url()))
      await dialog.getByRole('button', { name: 'Save & Continue' }).click()
      if (!(await saved).ok()) throw new Error('the access requirement was not saved')
      await dialog.getByText('Access Requirement Permissions').waitFor()
    })
    await dialog.getByRole('button', { name: 'Save', exact: true }).click()
    await dialog.getByRole('button', { name: 'Save', exact: true, disabled: false }).waitFor()

    const ar = await api('GET', `/repo/v1/accessRequirement/${accessRequirementId}`, { token: act.accessToken })
    if (JSON.stringify(ar.delegatedClientIds) !== JSON.stringify([clientId])) throw new Error(`the saved requirement delegates to ${ar.delegatedClientIds}`)
    await terminal(
      `GET /accessRequirement/${accessRequirementId}: a ManagedACTAccessRequirement on ${folder.id} whose delegatedClientIds are ["${clientId}"]`,
      `${GET} act /repo/v1/accessRequirement/${accessRequirementId}`,
      { expect: new RegExp(`"delegatedClientIds": \\[\\s*"${clientId}"\\s*\\]`) },
    )

    await api('POST', '/repo/v1/accessApproval', {
      token: act.accessToken, body: { requirementId: accessRequirementId, accessorId: dataManager.userId },
    })
    await terminal(
      `ACT approved the data manager: GET /accessRequirement/${accessRequirementId}/status, as the data manager, answers isApproved true`,
      `${GET} dataManager /repo/v1/accessRequirement/${accessRequirementId}/status`,
      { expect: /"isApproved": true/ },
    )
    await terminal(
      `The approved data manager's own session is refused ${file.id}: GET /entity/${file.id}/file answers 403`,
      `${GET} dataManager "/repo/v1/entity/${file.id}/file?redirect=false"`,
      { expect: /HTTP 403[\s\S]*can only be downloaded by one of the clients its access requirements accept/ },
    )
    await terminal(
      `Nor can the data manager, who uploaded it, go around the entity: GET /fileHandle/${fileHandleId}/url answers 403, since its storage serves files only through their entities`,
      `${GET} dataManager "/file/v1/fileHandle/${fileHandleId}/url?redirect=false"`,
      { expect: /HTTP 403[\s\S]*requested through the FileEntity/ },
    )

    // The download list is the data manager's, so the browser signs in as them
    await api('POST', '/repo/v1/download/list/add', {
      ...dm, body: { batchToAdd: [{ fileEntityId: file.id, versionNumber: 1 }] },
    })
    await context.addCookies([{ name: LOGIN_COOKIE, value: dataManager.accessToken, domain: 'localhost', path: '/' }])
    await step(`Signed in as the data manager, the download cart: its one file, ${file.id}, requires download through OAuth Client ${clientId}`, async () => {
      await open(page, storyUrl('download-downloadcartpage--demo'))
      const card = page.getByText(`Requires Download Through OAuth Client ${clientId}`)
      await card.first().waitFor({ timeout: 60_000 })
      if ((await card.count()) !== 1) throw new Error('the cart shows more than one delegated-client action')
      await page.getByText('1 File', { exact: true }).waitFor()
      await card.first().scrollIntoViewIfNeeded()
    })
  },
)
