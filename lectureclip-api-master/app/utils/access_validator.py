from fastapi import HTTPException
from app.supabase_client import supabase


def validate_file_access(job_id: str, user_id: str | None = None) -> dict:
    try:
        result = supabase.table("files").select("*").eq("job_id", job_id).execute()
        
        if not result.data or len(result.data) == 0:
            raise HTTPException(status_code=404, detail="File not found")
        
        file_record = result.data[0]
        is_public = file_record.get("public", False)
        file_user_id = file_record.get("user_id")
        
        if is_public:
            return file_record
        
        if not user_id:
            raise HTTPException(status_code=403, detail="Access denied - authentication required")
        
        if user_id != file_user_id:
            raise HTTPException(status_code=403, detail="Access denied - not your file")
        
        return file_record
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error validating file access: {str(e)}")
        raise HTTPException(status_code=500, detail="Error validating access")


def get_user_from_request(request_body: dict | None = None, cookies: dict | None = None) -> str | None:
    if request_body and request_body.get("userId"):
        return request_body.get("userId")
    
    if cookies:
        return cookies.get("lectureclip_user_id")
    
    return None
