"""Looks up a file entity's file handle as the contributor and reads the object from LocalStack S3, printing its MD5."""
import hashlib
import json
import sys

import boto3
import synapseclient

entity_id = sys.argv[1]
token = json.load(open("local/.state/users.json"))["contributor"]["accessToken"]
syn = synapseclient.Synapse(configPath="local/.state/synapseConfig", silent=True)
syn.login(authToken=token, silent=True)
handle = syn.restGET(f"/entity/{entity_id}/filehandles")["list"][0]
print(f"{entity_id} file handle {handle['id']}: s3://{handle['bucketName']}/{handle['key']}")
print(f"file handle contentMd5: {handle['contentMd5']}, contentSize: {handle['contentSize']}")
localstack = boto3.client("s3", endpoint_url="http://localhost:4566", aws_access_key_id="test", aws_secret_access_key="test", region_name="us-east-1")
body = localstack.get_object(Bucket=handle["bucketName"], Key=handle["key"])["Body"].read()
md5 = hashlib.md5(body).hexdigest()
print(f"LocalStack S3 (http://localhost:4566) holds that object: {len(body)} bytes, MD5 {md5}")
print(body.decode(), end="")
if md5 != handle["contentMd5"]:
    sys.exit("the object in LocalStack S3 does not match the file handle")
print("MD5 matches the file handle")
