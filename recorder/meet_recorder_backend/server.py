

import os
import shutil
import requests
import whisper
import pickle
from datetime import datetime
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import google.generativeai as genai
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from dotenv import load_dotenv

# --- CONFIGURATION ---
load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") 
TEAMS_WEBHOOK_URL = os.getenv("TEAMS_WEBHOOK_URL")

# --- GOOGLE DOCS SETUP ---
SCOPES = ['https://www.googleapis.com/auth/documents', 'https://www.googleapis.com/auth/drive.file']

def get_google_creds():
    """Handles OAuth2 flow for Google Docs."""
    creds = None
    if os.path.exists('token.pickle'):
        with open('token.pickle', 'rb') as token:
            creds = pickle.load(token)
    
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            try:
                creds.refresh(Request())
            except Exception as e:
                print(f"Token refresh failed: {e}. Deleting corrupted token and re-authenticating...")
                if os.path.exists('token.pickle'):
                    os.remove('token.pickle')
                flow = InstalledAppFlow.from_client_secrets_file('credentials.json', SCOPES)
                creds = flow.run_local_server(port=0)
        else:
            flow = InstalledAppFlow.from_client_secrets_file('credentials.json', SCOPES)
            creds = flow.run_local_server(port=0)
        with open('token.pickle', 'wb') as token:
            pickle.dump(creds, token)
    return creds

def create_google_doc(title, transcript_text):
    """Creates a Doc and writes the transcript into it."""
    creds = get_google_creds()
    service = build('docs', 'v1', credentials=creds)
    drive_service = build('drive', 'v3', credentials=creds)

    # 1. Create the Doc
    doc = service.documents().create(body={'title': title}).execute()
    doc_id = doc.get('documentId')
    
    # 2. Write content
    requests_body = [
        {
            'insertText': {
                'location': {'index': 1},
                'text': "OFFICIAL TRANSCRIPT\n\n"
            }
        },
        {
            'insertText': {
                'location': {'index': 21},  # After "OFFICIAL TRANSCRIPT\n\n"
                'text': transcript_text
            }
        }
    ]
    service.documents().batchUpdate(documentId=doc_id, body={'requests': requests_body}).execute()
    
    # 3. Make it shareable (Anyone with link can view) - Optional but good for teams
    user_permission = {
        'type': 'anyone',
        'role': 'reader',
    }
    drive_service.permissions().create(fileId=doc_id, body=user_permission).execute()

    return f"https://docs.google.com/document/d/{doc_id}/edit"

# --- LOAD WHISPER ---
print("Loading Whisper model locally...")
model = whisper.load_model("base")

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
genai.configure(api_key=GEMINI_API_KEY)

@app.post("/upload")
async def process_audio(file: UploadFile = File(...)):
    print(f"Received file: {file.filename}")
    temp_filename = f"temp_{file.filename}"
    with open(temp_filename, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        # 1. Transcribe
        print("Transcribing...")
        result = model.transcribe(temp_filename)
        transcript = result["text"]
        
        # 2. Create Google Doc
        print("Creating Google Doc...")
        try:
            timestamp = datetime.now().strftime("%Y-%m-%d %H:%M")
            doc_title = f"Meeting Transcript - {timestamp}"
            doc_link = create_google_doc(doc_title, transcript)
        except Exception as e:
            print(f"Google Doc creation failed: {e}")
            doc_link = None
        
        # 3. Summarize
        # print("Summarizing...")
        # gemini = genai.GenerativeModel('gemini-2.5-flash')
        # prompt = f"Summarize this meeting transcript concisely:\n\n{transcript}"
        # summary = gemini.generate_content(prompt).text

        # 4. Send to Teams with Link
        print("Sending to Teams...")
        send_to_teams(transcript, doc_link)

        os.remove(temp_filename)
        return {"status": "success", "doc_link": doc_link, "summary": "summary"}

    except Exception as e:
        print(f"Error: {e}")
        return {"status": "error", "message": str(e)}

def send_to_teams(summary, doc_link=None):
    body_items = [
        {"type": "TextBlock", "text": "Meeting Summary", "weight": "Bolder", "size": "Large"},
        {"type": "TextBlock", "text": summary, "wrap": True},
        {"type": "TextBlock", "text": "---", "separator": True},
    ]
    
    if doc_link:
        body_items.append({
            "type": "TextBlock", 
            "text": f"[📄 View Full Transcript in Google Docs]({doc_link})", 
            "wrap": True,
            "weight": "Bolder",
            "color": "Accent"
        })
    else:
        body_items.append({
            "type": "TextBlock", 
            "text": "⚠️ Google Docs creation failed - transcript saved locally", 
            "wrap": True,
            "color": "Warning"
        })
    
    payload = {
        "type": "message",
        "attachments": [
            {
                "contentType": "application/vnd.microsoft.card.adaptive",
                "content": {
                    "type": "AdaptiveCard",
                    "body": body_items,
                    "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
                    "version": "1.2"
                }
            }
        ]
    }
    requests.post(TEAMS_WEBHOOK_URL, json=payload)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)