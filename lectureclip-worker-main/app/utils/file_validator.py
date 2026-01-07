import os
from typing import Optional, Tuple
import magic

MIME_TYPE_MAPPING = {
    'audio/mpeg': 'mp3',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/vorbis': 'ogg',
    'video/mp4': 'mp4',
    'video/x-matroska': 'mkv',
    'application/pdf': 'pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'text/plain': 'txt',
}

def detect_file_type_by_content(file_path: str) -> Optional[str]:
    if not os.path.exists(file_path):
        return None
    
    try:
        mime = magic.Magic(mime=True)
        mime_type = mime.from_file(file_path)
        
        if mime_type in MIME_TYPE_MAPPING:
            return MIME_TYPE_MAPPING[mime_type]
        
        if mime_type.startswith('text/'):
            return 'txt'
        if mime_type.startswith('audio/'):
            for key, value in MIME_TYPE_MAPPING.items():
                if key.startswith('audio/') and mime_type in key:
                    return value
            return 'audio'
        if mime_type.startswith('video/'):
            for key, value in MIME_TYPE_MAPPING.items():
                if key.startswith('video/') and mime_type in key:
                    return value
            return 'video'
        
        return None
    except Exception:
        return None

def validate_file_content(file_path: str, expected_type: str) -> bool:
    try:
        if expected_type in ['pdf', 'docx', 'mp4', 'mkv', 'mp3', 'wav', 'ogg', 'audio', 'video']:
            size = os.path.getsize(file_path)
            return size > 1024
        
        elif expected_type == 'txt':
            with open(file_path, 'r', encoding='utf-8') as f:
                f.read(1024)
            return True
        
        return True
    except Exception:
        return False

def get_safe_file_type(file_path: str, claimed_extension: str) -> Tuple[str, bool]:
    real_type = detect_file_type_by_content(file_path)
    
    if real_type is None:
        return claimed_extension, False
    
    is_valid_content = validate_file_content(file_path, real_type)
    
    if not is_valid_content:
        return real_type, False
    
    extension_matches = claimed_extension.lower() == real_type.lower()
    
    return real_type, extension_matches

def is_supported_file_type(file_type: str) -> bool:
    supported_types = ['txt', 'pdf', 'docx', 'mp3', 'wav', 'mp4', 'mkv']
    return file_type.lower() in supported_types
