"""A synapseclient session against the local stack: sign in, create a project, upload a file and download it."""
import tempfile
import time

import boto3
import synapseclient

syn = synapseclient.Synapse(configPath="local/.state/synapseConfig", silent=True)
syn.login(silent=True)
print(f"repoEndpoint: {syn.repoEndpoint}")
print(f"signed in as: {syn.getUserProfile()['userName']}")
project = syn.store(synapseclient.Project(f"Python client capture {int(time.time())}"))
print(f"created project: {project.id} {project.name}")
work = tempfile.mkdtemp()
with open(f"{work}/measurements.csv", "w") as f:
    f.write("sample,value\nA,1.5\nB,2.25\n")
stored = syn.store(synapseclient.File(f"{work}/measurements.csv", parent=project))
handle = syn.restGET(f"/entity/{stored.id}/filehandles")["list"][0]
print(f"uploaded file: {stored.id}, file handle {handle['id']} in s3://{handle['bucketName']}/{handle['key']}")
localstack = boto3.client("s3", endpoint_url="http://localhost:4566", aws_access_key_id="test", aws_secret_access_key="test", region_name="us-east-1")
head = localstack.head_object(Bucket=handle["bucketName"], Key=handle["key"])
print(f"LocalStack S3 (http://localhost:4566) holds that object: {head['ContentLength']} bytes")
got = syn.get(stored.id, downloadLocation=tempfile.mkdtemp())
print(f"downloaded {got.name}:")
print(open(got.path).read(), end="")
