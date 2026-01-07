import os
import json
import boto3
import time
from typing import Optional


try:
    sqs = boto3.client('sqs', region_name='eu-west-1')
except Exception as e:
    print(f"DEBUG: Failed to create SQS client: {e}", flush=True)
    raise

try:
    ecs = boto3.client('ecs', region_name='eu-west-1')
except Exception as e:
    print(f"DEBUG: Failed to create ECS client: {e}", flush=True)
    raise


QUEUE_JOBS_URL = os.getenv('QUEUE_JOBS_URL')
ECS_CLUSTER = os.getenv('ECS_CLUSTER', 'lectureclip-cluster')
ECS_TASK_DEFINITION = os.getenv('ECS_TASK_DEFINITION', 'lectureclip-worker')
SUBNETS = [s.strip() for s in os.getenv('SUBNETS', '').split(',')] 
SECURITY_GROUPS = [s.strip() for s in os.getenv('SECURITY_GROUPS', '').split(',')] 

print(f"DEBUG: QUEUE_JOBS_URL={QUEUE_JOBS_URL}", flush=True)
print(f"DEBUG: ECS_CLUSTER={ECS_CLUSTER}", flush=True)
print(f"DEBUG: SUBNETS={SUBNETS}", flush=True)

def receive_messages() -> Optional[list]:
    try:
        print(f"[DEBUG] Calling sqs.receive_message with timeout 20s...", flush=True)
        response = sqs.receive_message(
            QueueUrl=QUEUE_JOBS_URL,
            MaxNumberOfMessages=10,
            WaitTimeSeconds=20 
        )
        messages = response.get('Messages', [])
        return messages
    except Exception as e:
        print(f"Error receiving messages: {e}", flush=True)
        import traceback
        traceback.print_exc()
        return None

def launch_worker_task(job_data: dict, message_receipt_handle: str) -> bool:
    try:
        print(f"[DEBUG] Launching task with env vars: JOB_ID={job_data.get('jobId')}, FILE_TYPE={job_data.get('fileType')}", flush=True)
        
        response = ecs.run_task(
            cluster=ECS_CLUSTER,
            taskDefinition=ECS_TASK_DEFINITION,
            launchType='FARGATE',
            networkConfiguration={
                'awsvpcConfiguration': {
                    'subnets': SUBNETS,
                    'securityGroups': SECURITY_GROUPS,
                    'assignPublicIp': 'ENABLED'  
                }
            },
            overrides={
                'containerOverrides': [
                    {
                        'name': 'lectureclip-worker',
                        'environment': [
                            {'name': 'JOB_ID', 'value': str(job_data.get('jobId', ''))},
                            {'name': 'USER_ID', 'value': str(job_data.get('userId', ''))},
                            {'name': 'FILE_TYPE', 'value': str(job_data.get('fileType', ''))},
                            {'name': 'FILE_NAME', 'value': str(job_data.get('original_file_name', ''))},
                            {'name': 'FILE_KEY', 'value': str(job_data.get('fileKey', ''))},
                            {'name': 'LANGUAGE_CODE', 'value': str(job_data.get('languageCode', ''))},
                            {'name': 'SOURCE_TYPE', 'value': str(job_data.get('source_type', 'upload'))},
                            # This ones are ONLY for narration 
                            {'name': 'SUMMARY_TEXT', 'value': str(job_data.get('summaryText', ''))},
                            {'name': 'INSTRUCTIONS', 'value': str(job_data.get('instructions', ''))},
                            {'name': 'VOICE', 'value': str(job_data.get('voice', 'am_echo'))},
                            {'name': 'SOURCE_JOB_ID', 'value': str(job_data.get('sourceJobId', ''))},
                        ]
                    }
                ]
            }
        )
        
        
        if response.get('tasks'):
            task_arn = response['tasks'][0].get('taskArn', 'unknown')
            print(f"Task launched successfully: {task_arn}", flush=True)
            return True
        else:
            print(f"[ERROR] No tasks created. Failures: {response.get('failures', [])}", flush=True)
            return False
            
    except Exception as e:
        print(f"Error launching task: {e}", flush=True)
        import traceback
        traceback.print_exc()
        return False

def delete_message(receipt_handle: str) -> bool:
    try:
        sqs.delete_message(
            QueueUrl=QUEUE_JOBS_URL,
            ReceiptHandle=receipt_handle
        )
        return True
    except Exception as e:
        print(f"Error deleting message: {e}")
        return False

def main() -> None:
    print(f"Starting dispatcher... listening to {QUEUE_JOBS_URL}", flush=True)
    
    while True:
        try:
            messages = receive_messages()
            print(f"[DEBUG] receive_messages returned: {messages}", flush=True)
            
            if messages:
                for message in messages:
                    try:
                        job_data = json.loads(message['Body'])
                        
                        if launch_worker_task(job_data, message['ReceiptHandle']):
                            # Only delete if task launched successfully!!
                            delete_message(message['ReceiptHandle'])
                    except json.JSONDecodeError as e:
                        print(f"Error parsing message: {e}")
                        delete_message(message['ReceiptHandle'])
                    except Exception as e:
                        print(f"Error processing message: {e}")
            else:
                print("No messages, waiting...")
                
        except Exception as e:
            print(f"Dispatcher error: {e}")
            time.sleep(5) 

if __name__ == "__main__":
    main()
