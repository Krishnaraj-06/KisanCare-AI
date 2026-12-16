# -*- coding: utf-8 -*-
from flask import Flask, request, jsonify
from flask_cors import CORS
import html
import os
import re
import secrets
from dotenv import load_dotenv
import requests
import base64
import json
from datetime import datetime
from itsdangerous import URLSafeTimedSerializer

try:
    from backend.db import authenticate_user, create_user, init_db
except ImportError:
    from db import authenticate_user, create_user, init_db

load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY') or secrets.token_hex(32)

allowed_origins = [
    origin.strip()
    for origin in os.getenv('ALLOWED_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173').split(',')
    if origin.strip()
]
CORS(app, origins=allowed_origins)

GROQ_API_KEY = os.getenv('GROQ_API_KEY')
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
GOOGLE_API_KEY = os.getenv('GOOGLE_API_KEY')  # Free Gemini Vision
OPENWEATHER_API_KEY = os.getenv('OPENWEATHER_API_KEY', 'demo')

init_db()
_token_serializer = URLSafeTimedSerializer(app.config['SECRET_KEY'])
conversation_history = {}


def _issue_auth_token(user: dict) -> str:
    return _token_serializer.dumps({'id': user['id'], 'email': user['email'], 'role': user.get('role', 'farmer')})


@app.route('/')
def home():
    return "KisanCare AI Backend Running"


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'kisancare-ai'})


@app.route('/auth/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'success': False, 'error': 'Email and password required'}), 400

    user_response = create_user(data, created_at=datetime.now().isoformat())
    if user_response is None:
        return jsonify({'success': False, 'error': 'Email already registered'}), 400

    return jsonify({'success': True, 'user': user_response, 'token': _issue_auth_token(user_response)})


@app.route('/auth/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'success': False, 'error': 'Email and password required'}), 400

    user_response = authenticate_user(email, password)
    if not user_response:
        return jsonify({'success': False, 'error': 'Invalid email or password'}), 401

    return jsonify({'success': True, 'user': user_response, 'token': _issue_auth_token(user_response)})

@app.route('/weather', methods=['GET'])
def get_weather():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    location = request.args.get('location', 'India')
    
    try:
        if lat and lon:
            url = f'https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto'
        else:
            url = 'https://api.open-meteo.com/v1/forecast?latitude=20.5937&longitude=78.9629&current_weather=true&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto'
        
        response = requests.get(url, timeout=5)
        
        if response.status_code == 200:
            data = response.json()
            current = data['current_weather']
            weather_code = current['weathercode']
            conditions = {
                0: 'Clear', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
                45: 'Foggy', 48: 'Foggy', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle',
                61: 'Rain', 63: 'Rain', 65: 'Heavy Rain', 71: 'Snow', 73: 'Snow',
                75: 'Heavy Snow', 77: 'Snow', 80: 'Rain Showers', 81: 'Rain Showers',
                82: 'Heavy Rain Showers', 85: 'Snow Showers', 86: 'Heavy Snow Showers',
                95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm'
            }
            
            weather_data = {
                'temperature': round(current['temperature']),
                'humidity': 65,
                'windSpeed': round(current['windspeed']),
                'condition': conditions.get(weather_code, 'Clear'),
                'description': conditions.get(weather_code, 'clear sky').lower(),
                'location': location
            }
            return jsonify(weather_data)
        else:
            return jsonify({'temperature': 28, 'humidity': 65, 'windSpeed': 12, 'condition': 'Clear', 'description': 'clear sky', 'location': location})
    except Exception as e:
        print(f'Weather API Error: {e}')
        return jsonify({'temperature': 28, 'humidity': 65, 'windSpeed': 12, 'condition': 'Clear', 'description': 'clear sky', 'location': location})

@app.route('/weather/detailed', methods=['GET'])
def get_detailed_weather():
    location = request.args.get('location', 'Delhi')
    
    try:
        # Geocoding to get coordinates
        geo_url = f'https://geocoding-api.open-meteo.com/v1/search?name={location}&count=1'
        geo_response = requests.get(geo_url, timeout=5)
        geo_data = geo_response.json()
        
        if not geo_data.get('results'):
            return jsonify({'error': 'Location not found'}), 404
        
        result = geo_data['results'][0]
        lat = result['latitude']
        lon = result['longitude']
        location_name = result['name']
        country = result.get('country', '')
        
        # Get weather data
        weather_url = f'https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=7'
        weather_response = requests.get(weather_url, timeout=5)
        weather_data = weather_response.json()
        
        conditions = {
            0: 'Clear', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
            45: 'Foggy', 48: 'Foggy', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle',
            61: 'Rain', 63: 'Rain', 65: 'Heavy Rain', 71: 'Snow', 73: 'Snow',
            75: 'Heavy Snow', 77: 'Snow', 80: 'Rain Showers', 81: 'Rain Showers',
            82: 'Heavy Rain Showers', 85: 'Snow Showers', 86: 'Heavy Snow Showers',
            95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm'
        }
        
        current = weather_data['current']
        daily = weather_data['daily']
        
        forecast = []
        days = ['Today', 'Tomorrow', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7']
        for i in range(7):
            forecast.append({
                'day': days[i],
                'date': daily['time'][i],
                'tempMax': round(daily['temperature_2m_max'][i]),
                'tempMin': round(daily['temperature_2m_min'][i]),
                'condition': conditions.get(daily['weather_code'][i], 'Clear'),
                'precipitation': round(daily['precipitation_sum'][i], 1),
                'precipitationProb': daily['precipitation_probability_max'][i],
                'windSpeed': round(daily['wind_speed_10m_max'][i])
            })
        
        response_data = {
            'location': f"{location_name}, {country}",
            'coordinates': {'lat': lat, 'lon': lon},
            'current': {
                'temperature': round(current['temperature_2m']),
                'feelsLike': round(current['apparent_temperature']),
                'humidity': current['relative_humidity_2m'],
                'windSpeed': round(current['wind_speed_10m']),
                'windDirection': current['wind_direction_10m'],
                'precipitation': current['precipitation'],
                'condition': conditions.get(current['weather_code'], 'Clear'),
                'weatherCode': current['weather_code']
            },
            'forecast': forecast
        }
        
        return jsonify(response_data)
    
    except Exception as e:
        print(f'Detailed Weather API Error: {e}')
        return jsonify({'error': str(e)}), 500

@app.route('/chat', methods=['POST'])
def chat():
    user_id = request.form.get('userId') or (request.json.get('userId', 'anonymous') if request.is_json else 'anonymous')
    message = request.form.get('message') or (request.json.get('message', '') if request.is_json else '')
    image = request.files.get('image')
    
    if not message and not image:
        return jsonify({'reply': 'Please provide a message or image'}), 400
    
    if user_id not in conversation_history:
        conversation_history[user_id] = []
    
    try:
        if image:
            image_bytes = image.read()
            image_b64 = base64.b64encode(image_bytes).decode('utf-8')
            
            # Try Google Gemini first (FREE), then OpenAI
            if GOOGLE_API_KEY:
                prompt = f"""Analyze this crop/plant image for disease detection:

Disease/Issue: [Identify what you see]
Severity: [Mild/Moderate/Severe]
Cause: [Root cause]
Treatment:
   - Immediate action
   - Specific products
   - Application method
Prevention: [3 tips]
Cost: Rs [estimate]

{f'User Question: {message}' if message else ''}

If NOT a crop image, explain what you see and ask for crop image."""
                
                conversation_history[user_id].append({'role': 'user', 'content': f'[Image] {message}' if message else '[Image]'})
                
                # Google Gemini Vision API with fallback
                gemini_models = ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-2.5-flash']
                response = None
                for model in gemini_models:
                    response = requests.post(
                        f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={GOOGLE_API_KEY}',
                        headers={'Content-Type': 'application/json'},
                        json={'contents': [{'parts': [{'text': prompt}, {'inline_data': {'mime_type': 'image/jpeg', 'data': image_b64}}]}]},
                        timeout=30
                    )
                    result_check = response.json()
                    if 'candidates' in result_check:
                        break
            elif OPENAI_API_KEY:
                prompt = f"""Analyze this image for crop disease detection:

Disease/Issue: [Identify what you see]
Severity: [Mild/Moderate/Severe]
Cause: [Root cause]
Treatment:
   - Immediate action
   - Specific products
   - Application method
Prevention: [3 tips]
Cost: Rs [estimate]

{f'User Question: {message}' if message else ''}

If this is NOT a crop/plant image, politely explain what you see and ask for a crop image."""
                
                conversation_history[user_id].append({'role': 'user', 'content': f'[Image] {message}' if message else '[Image]'})
                
                response = requests.post(
                    'https://api.openai.com/v1/chat/completions',
                    headers={'Authorization': f'Bearer {OPENAI_API_KEY}', 'Content-Type': 'application/json'},
                    json={
                        'model': 'gpt-4o',
                        'messages': [{
                            'role': 'user',
                            'content': [
                                {'type': 'text', 'text': prompt},
                                {'type': 'image_url', 'image_url': {'url': f'data:image/jpeg;base64,{image_b64}', 'detail': 'high'}}
                            ]
                        }],
                        'max_tokens': 500
                    },
                    timeout=30
                )
            else:
                prompt = f"""I can help with crop diseases! Please describe:
- What crop?
- Symptoms? (yellowing, spots, wilting)
- Which part affected?

{f'Your Question: {message}' if message else ''}

I'll provide disease ID, treatment, prevention, and cost estimates."""
                
                conversation_history[user_id].append({'role': 'user', 'content': f'[Image] {message}' if message else '[Image]'})
                
                response = requests.post(
                    'https://api.groq.com/openai/v1/chat/completions',
                    headers={'Authorization': f'Bearer {GROQ_API_KEY}', 'Content-Type': 'application/json'},
                    json={
                        'model': 'llama-3.3-70b-versatile',
                        'messages': [
                            {'role': 'system', 'content': 'You are an agricultural expert. Provide practical advice.'},
                            {'role': 'user', 'content': prompt}
                        ]
                    },
                    timeout=30
                )
        else:
            conversation_history[user_id].append({'role': 'user', 'content': message})
            
            messages = [{'role': 'system', 'content': '''You are KisanCare AI, an expert agricultural assistant for Indian farmers. Always respond in a clean, structured format using these rules:
- Use **bold** for section headings (e.g. **Diagnosis:**, **Treatment:**, **Prevention:**)
- Use bullet points (- ) for lists
- Keep each section short and actionable
- If asked in Hindi/Hinglish, respond in both English and Hindi
- Never dump a wall of text; always break into labeled sections
Example structure for a disease query:
**Diagnosis:** ...
**Severity:** Mild / Moderate / Severe
**Cause:** ...
**Treatment:**
- Step 1
- Step 2
**Prevention:**
- Tip 1
**Estimated Cost:** Rs ...'''}]
            messages.extend(conversation_history[user_id][-6:])
            
            response = requests.post(
                'https://api.groq.com/openai/v1/chat/completions',
                headers={'Authorization': f'Bearer {GROQ_API_KEY}', 'Content-Type': 'application/json'},
                json={'model': 'llama-3.3-70b-versatile', 'messages': messages},
                timeout=30,
                verify=True
            )
        
        result = response.json()
        print("API Response received")
        
        # Handle Google Gemini response format
        if GOOGLE_API_KEY and 'candidates' in result:
            reply = result['candidates'][0]['content']['parts'][0]['text']
        elif 'error' in result:
            print(f"API Error: {result.get('error', {})}")
            return jsonify({'reply': f"API Error: {result['error'].get('message', 'Unknown error')}"}), 500
        else:
            reply = result['choices'][0]['message']['content']
        conversation_history[user_id].append({'role': 'assistant', 'content': reply})
        
        return jsonify({'reply': reply, 'hasImage': bool(image)})
    
    except requests.exceptions.RequestException as e:
        print(f"Chat Network Error: {str(e)}")
        return jsonify({'reply': 'Network error connecting to AI service. Please check your internet connection and try again.'}), 503
    except Exception as e:
        print(f"Chat Error: {str(e)}")
        return jsonify({'reply': f'Error: {str(e)}'}), 500

@app.route('/decision-support', methods=['POST'])
def decision_support():
    data = request.json
    
    lat = data.get('latitude')
    lon = data.get('longitude')
    location_name = data.get('locationName', 'Unknown')
    crop = data.get('crop')
    season = data.get('season')
    growth_stage = data.get('growthStage')
    soil_type = data.get('soilType', 'Not specified')
    weather = data.get('weather', {})
    
    prompt = f"""You are an AI-powered agricultural decision support system for Indian farmers.

Location Details:
Latitude: {lat}
Longitude: {lon}
District/State: {location_name}

Crop Selected: {crop}
Season: {season}
Growth Stage: {growth_stage}

Live Weather Data:
Temperature: {weather.get('temperature', 'N/A')} °C
Humidity: {weather.get('humidity', 'N/A')} %
Wind Speed: {weather.get('windSpeed', 'N/A')} km/h
Condition: {weather.get('condition', 'N/A')}

Soil Data:
Soil Type: {soil_type}

Based on the above data:

1. **Weather Stress Risk Analysis**: Analyze risk level (Low/Medium/High) with specific reason based on current weather and crop requirements.

2. **Irrigation Recommendation**: Provide exact irrigation amount in mm and optimal timeframe (morning/evening) based on growth stage, weather, and soil type.

3. **Fertilizer Application**: Suggest specific fertilizer type, quantity per acre, and application method if required at this growth stage.

4. **Pest/Disease Risk Prediction**: Identify specific pests/diseases likely to occur given this crop, weather conditions, and season. Include severity and preventive measures.

5. **7-Day Action Plan**: Create a day-by-day actionable plan with specific tasks.

6. **Crop Suitability**: If this crop is unsuitable for this region/season, suggest 3 better alternative crops with suitability percentage and reason.

Format output in HTML with proper headings, lists, and emphasis. Keep it structured, clear, practical, and field-ready. Avoid generic advice. Focus on decisions, not theory. Use Indian context (Rs for currency, local fertilizer brands if possible)."""
    
    try:
        response = requests.post(
            'https://api.groq.com/openai/v1/chat/completions',
            headers={'Authorization': f'Bearer {GROQ_API_KEY}', 'Content-Type': 'application/json'},
            json={
                'model': 'llama-3.3-70b-versatile',
                'messages': [
                    {'role': 'system', 'content': 'You are an expert agricultural decision support AI specializing in Indian farming. Provide precise, actionable, field-ready advice.'},
                    {'role': 'user', 'content': prompt}
                ],
                'temperature': 0.7,
                'max_tokens': 2000
            },
            timeout=30
        )
        
        result = response.json()
        
        if 'error' in result:
            return jsonify({'error': f"API Error: {result['error'].get('message', 'Unknown error')}"}), 500
        
        analysis = result['choices'][0]['message']['content']

        # Escape any raw HTML before formatting markdown safely
        safe_text = html.escape(analysis)
        safe_text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', safe_text)
        safe_text = safe_text.replace('\n\n', '</p><p>')
        safe_text = safe_text.replace('\n- ', '<li>').replace('\n', '<br>')
        analysis = f'<p>{safe_text}</p>'

        return jsonify({'analysis': analysis})
    
    except requests.exceptions.RequestException as e:
        return jsonify({'error': f'Network error: {str(e)}'}), 503
    except Exception as e:
        return jsonify({'error': f'Error: {str(e)}'}), 500

@app.route('/image', methods=['POST'])
def analyze_image():
    if 'image' not in request.files:
        return jsonify({'error': 'No image provided'}), 400
    
    file = request.files['image']
    question = request.form.get('question', '') or request.form.get('message', '')
    
    try:
        image_bytes = file.read()
        image_b64 = base64.b64encode(image_bytes).decode('utf-8')
        
        structured_prompt = f"""Analyze this crop/plant image and respond ONLY in this exact format with these exact labels:

DISEASE: [name of disease or issue, e.g. "Leaf Blight" or "Healthy Plant"]
SEVERITY: [exactly one of: Mild / Moderate / Severe / Healthy]
CAUSE: [one sentence root cause]
TREATMENT:
- [step 1]
- [step 2]
- [step 3]
PREVENTION:
- [tip 1]
- [tip 2]
- [tip 3]
COST: Rs [low estimate] - Rs [high estimate]

{f'Additional question: {question}' if question else ''}
If this is NOT a crop/plant image, still use the same format but set DISEASE to "Not a crop image" and explain in CAUSE."""

        reply = None

        # 1. Try Groq with vision model (meta-llama/llama-4-scout-17b-16e-instruct supports images)
        if GROQ_API_KEY:
            try:
                groq_resp = requests.post(
                    'https://api.groq.com/openai/v1/chat/completions',
                    headers={'Authorization': f'Bearer {GROQ_API_KEY}', 'Content-Type': 'application/json'},
                    json={
                        'model': 'meta-llama/llama-4-scout-17b-16e-instruct',
                        'messages': [{
                            'role': 'user',
                            'content': [
                                {'type': 'text', 'text': structured_prompt},
                                {'type': 'image_url', 'image_url': {'url': f'data:image/jpeg;base64,{image_b64}'}}
                            ]
                        }],
                        'max_tokens': 1024
                    },
                    timeout=30
                )
                groq_result = groq_resp.json()
                if 'choices' in groq_result:
                    reply = groq_result['choices'][0]['message']['content']
            except Exception as e:
                print(f'Groq vision error: {e}')

        # 2. Fallback: Gemini
        if not reply and GOOGLE_API_KEY:
            for model in ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-2.0-flash-lite']:
                try:
                    g_resp = requests.post(
                        f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={GOOGLE_API_KEY}',
                        headers={'Content-Type': 'application/json'},
                        json={'contents': [{'parts': [{'text': structured_prompt}, {'inline_data': {'mime_type': 'image/jpeg', 'data': image_b64}}]}]},
                        timeout=30
                    )
                    g_result = g_resp.json()
                    if 'candidates' in g_result:
                        reply = g_result['candidates'][0]['content']['parts'][0]['text']
                        break
                except Exception as e:
                    print(f'Gemini {model} error: {e}')

        # 3. Fallback: OpenAI
        if not reply and OPENAI_API_KEY:
            try:
                oa_resp = requests.post(
                    'https://api.openai.com/v1/chat/completions',
                    headers={'Authorization': f'Bearer {OPENAI_API_KEY}', 'Content-Type': 'application/json'},
                    json={'model': 'gpt-4o', 'messages': [{'role': 'user', 'content': [{'type': 'text', 'text': structured_prompt}, {'type': 'image_url', 'image_url': {'url': f'data:image/jpeg;base64,{image_b64}'}}]}], 'max_tokens': 500},
                    timeout=30
                )
                oa_result = oa_resp.json()
                if 'choices' in oa_result:
                    reply = oa_result['choices'][0]['message']['content']
            except Exception as e:
                print(f'OpenAI error: {e}')

        if not reply:
            return jsonify({'error': 'All AI services are currently unavailable. Please try again later.'}), 503
        
        return jsonify({
            'reply': reply,
            'analysis': {'status': 'analyzed', 'type': 'crop_disease_detection'}
        })
    
    except Exception as e:
        return jsonify({'error': f'Image analysis failed: {str(e)}'}), 500

MANDI_FALLBACK = [
    {'commodity': 'Wheat', 'market': 'Delhi', 'state': 'Delhi', 'min_price': 2100, 'max_price': 2300, 'modal_price': 2200, 'date': '2025-01-01'},
    {'commodity': 'Rice', 'market': 'Amritsar', 'state': 'Punjab', 'min_price': 1900, 'max_price': 2100, 'modal_price': 2000, 'date': '2025-01-01'},
    {'commodity': 'Onion', 'market': 'Nashik', 'state': 'Maharashtra', 'min_price': 800, 'max_price': 1200, 'modal_price': 1000, 'date': '2025-01-01'},
    {'commodity': 'Tomato', 'market': 'Pune', 'state': 'Maharashtra', 'min_price': 600, 'max_price': 1000, 'modal_price': 800, 'date': '2025-01-01'},
    {'commodity': 'Potato', 'market': 'Agra', 'state': 'Uttar Pradesh', 'min_price': 700, 'max_price': 900, 'modal_price': 800, 'date': '2025-01-01'},
    {'commodity': 'Maize', 'market': 'Ludhiana', 'state': 'Punjab', 'min_price': 1700, 'max_price': 1900, 'modal_price': 1800, 'date': '2025-01-01'},
    {'commodity': 'Soybean', 'market': 'Indore', 'state': 'Madhya Pradesh', 'min_price': 3800, 'max_price': 4200, 'modal_price': 4000, 'date': '2025-01-01'},
    {'commodity': 'Cotton', 'market': 'Rajkot', 'state': 'Gujarat', 'min_price': 5800, 'max_price': 6200, 'modal_price': 6000, 'date': '2025-01-01'},
    {'commodity': 'Sugarcane', 'market': 'Kolhapur', 'state': 'Maharashtra', 'min_price': 280, 'max_price': 320, 'modal_price': 300, 'date': '2025-01-01'},
    {'commodity': 'Mustard', 'market': 'Jaipur', 'state': 'Rajasthan', 'min_price': 4800, 'max_price': 5200, 'modal_price': 5000, 'date': '2025-01-01'},
]

CROP_IMAGES = {
    'wheat':        'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/Wheat_field_at_Groenlo_-_panoramio.jpg/320px-Wheat_field_at_Groenlo_-_panoramio.jpg',
    'rice':         'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/White_rice.jpg/320px-White_rice.jpg',
    'onion':        'https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/Onion_on_White.JPG/320px-Onion_on_White.JPG',
    'tomato':       'https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Tomato_je.jpg/320px-Tomato_je.jpg',
    'potato':       'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Potato_and_cross_section.jpg/320px-Potato_and_cross_section.jpg',
    'maize':        'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Ear_of_corn.jpg/240px-Ear_of_corn.jpg',
    'soybean':      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Soybean.USDA.jpg/320px-Soybean.USDA.jpg',
    'soyabean':     'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Soybean.USDA.jpg/320px-Soybean.USDA.jpg',
    'cotton':       'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Cotton_plant.jpg/320px-Cotton_plant.jpg',
    'sugarcane':    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Sugarcane_field.jpg/320px-Sugarcane_field.jpg',
    'mustard':      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Mustard-leaves.jpg/320px-Mustard-leaves.jpg',
    'cauliflower':  'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Cauliflower_2.jpg/320px-Cauliflower_2.jpg',
    'brinjal':      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/Eggplant_Solanum_melongena.jpg/320px-Eggplant_Solanum_melongena.jpg',
    'apple':        'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Red_Apple.jpg/320px-Red_Apple.jpg',
    'banana':       'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Banana-Platano.jpg/320px-Banana-Platano.jpg',
    'mango':        'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Hapus_Mango.jpg/320px-Hapus_Mango.jpg',
    'grapes':       'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Table_grapes_on_white.jpg/320px-Table_grapes_on_white.jpg',
    'garlic':       'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Garlic_bulb_white_background.jpg/320px-Garlic_bulb_white_background.jpg',
    'ginger':       'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Ginger_rhizome.jpg/320px-Ginger_rhizome.jpg',
    'chilli':       'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Chili_peppers_in_bowl.jpg/320px-Chili_peppers_in_bowl.jpg',
    'green chilli': 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Green-chilli.jpg/320px-Green-chilli.jpg',
    'coriander':    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Coriander_%28Coriandrum_sativum%29_plant.jpg/320px-Coriander_%28Coriandrum_sativum%29_plant.jpg',
    'groundnut':    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Peanuts_roasted.jpg/320px-Peanuts_roasted.jpg',
    'castor seed':  'https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Ricinus_communis_-_castor_oil_plant.jpg/320px-Ricinus_communis_-_castor_oil_plant.jpg',
    'guar':         'https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/Cluster_beans_%28Guar%29.jpg/320px-Cluster_beans_%28Guar%29.jpg',
    'green gram':   'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Mung_beans.jpg/320px-Mung_beans.jpg',
    'default':      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Camponotus_flavomarginatus_ant.jpg/320px-Camponotus_flavomarginatus_ant.jpg',
}

CROP_MANDI_DATA = {
    'wheat':        {'base': 2200, 'markets': ['Delhi', 'Ludhiana', 'Amritsar', 'Jaipur', 'Kanpur']},
    'rice':         {'base': 2000, 'markets': ['Amritsar', 'Patna', 'Kolkata', 'Hyderabad', 'Cuttack']},
    'onion':        {'base': 1000, 'markets': ['Nashik', 'Pune', 'Solapur', 'Lasalgaon', 'Pimpalgaon']},
    'tomato':       {'base': 800,  'markets': ['Pune', 'Bengaluru', 'Chennai', 'Hyderabad', 'Delhi']},
    'potato':       {'base': 800,  'markets': ['Agra', 'Kanpur', 'Lucknow', 'Patna', 'Delhi']},
    'maize':        {'base': 1800, 'markets': ['Ludhiana', 'Hyderabad', 'Pune', 'Indore', 'Rajkot']},
    'soybean':      {'base': 4000, 'markets': ['Indore', 'Bhopal', 'Nagpur', 'Aurangabad', 'Latur']},
    'soyabean':     {'base': 4000, 'markets': ['Indore', 'Bhopal', 'Nagpur', 'Aurangabad', 'Latur']},
    'cotton':       {'base': 6000, 'markets': ['Rajkot', 'Surendranagar', 'Nagpur', 'Adilabad', 'Sirsa']},
    'sugarcane':    {'base': 300,  'markets': ['Kolhapur', 'Pune', 'Lucknow', 'Meerut', 'Muzaffarnagar']},
    'mustard':      {'base': 5000, 'markets': ['Jaipur', 'Alwar', 'Bharatpur', 'Mathura', 'Agra']},
    'cauliflower':  {'base': 1500, 'markets': ['Delhi', 'Pune', 'Nashik', 'Bengaluru', 'Kolkata']},
    'brinjal':      {'base': 1200, 'markets': ['Pune', 'Chennai', 'Hyderabad', 'Bengaluru', 'Delhi']},
    'guar':         {'base': 3500, 'markets': ['Jodhpur', 'Bikaner', 'Jaipur', 'Hisar', 'Sirsa']},
    'apple':        {'base': 8000, 'markets': ['Delhi', 'Mumbai', 'Nashik', 'Bengaluru', 'Kolkata']},
    'green chilli': {'base': 4000, 'markets': ['Pune', 'Hyderabad', 'Chennai', 'Bengaluru', 'Delhi']},
    'chilli':       {'base': 4000, 'markets': ['Pune', 'Hyderabad', 'Chennai', 'Bengaluru', 'Delhi']},
    'coriander':    {'base': 2000, 'markets': ['Kota', 'Ramganj Mandi', 'Jaipur', 'Delhi', 'Indore']},
    'castor seed':  {'base': 5500, 'markets': ['Rajkot', 'Mehsana', 'Deesa', 'Jamnagar', 'Gondal']},
    'groundnut':    {'base': 5000, 'markets': ['Rajkot', 'Junagadh', 'Gondal', 'Jamnagar', 'Amreli']},
    'garlic':       {'base': 3000, 'markets': ['Indore', 'Kota', 'Jaipur', 'Delhi', 'Pune']},
    'ginger':       {'base': 4500, 'markets': ['Erode', 'Salem', 'Hyderabad', 'Delhi', 'Bengaluru']},
    'banana':       {'base': 1500, 'markets': ['Jalgaon', 'Pune', 'Bengaluru', 'Chennai', 'Hyderabad']},
    'mango':        {'base': 3000, 'markets': ['Ratnagiri', 'Hyderabad', 'Delhi', 'Bengaluru', 'Chennai']},
    'grapes':       {'base': 4000, 'markets': ['Nashik', 'Sangli', 'Pune', 'Hyderabad', 'Delhi']},
}

import random
from datetime import timedelta

@app.route('/mandi/insights', methods=['GET'])
def get_crop_insights():
    commodity = request.args.get('commodity', '').lower()
    if not commodity:
        return jsonify({'error': 'Commodity required'}), 400

    # normalize: "Green Gram(Moong)(Whole)" -> "green gram"
    commodity_key = commodity.split('(')[0].strip()
    crop_meta = CROP_MANDI_DATA.get(commodity_key) or CROP_MANDI_DATA.get(commodity)
    today = datetime.now()

    # --- Step 1: Fetch real prices from data.gov.in ---
    real_records = []
    try:
        api_key = os.getenv('DATA_GOV_KEY')
        if api_key:
            resp = requests.get(
                'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070',
                params={'api-key': api_key, 'format': 'json', 'limit': '50',
                        'filters[commodity]': commodity.title()},
                timeout=6
            )
            rdata = resp.json()
            real_records = rdata.get('records', [])
    except Exception as e:
        print(f'data.gov.in fetch error: {e}')

    # --- Step 2: Derive base price (real if available, else hardcoded) ---
    fallback_base = crop_meta['base'] if crop_meta else 1000
    fallback_markets = crop_meta['markets'] if crop_meta else ['Delhi', 'Mumbai', 'Pune', 'Chennai', 'Bengaluru']
    if real_records:
        prices = [float(r.get('modal_price', 0)) for r in real_records if r.get('modal_price')]
        base = round(sum(prices) / len(prices)) if prices else fallback_base
    else:
        base = fallback_base

    # --- Step 3: 7-day trend anchored to real base ---
    trend = []
    price = base * random.uniform(0.92, 0.97)
    for i in range(7):
        price = price * random.uniform(0.98, 1.03)
        trend.append({
            'date': (today - timedelta(days=6 - i)).strftime('%d %b'),
            'price': round(price)
        })
    trend[-1]['price'] = base  # last day = today's real price

    last_price = base

    # --- Step 4: 4-day prediction (simple moving average momentum) ---
    recent_avg = sum(t['price'] for t in trend[-3:]) / 3
    momentum = (trend[-1]['price'] - trend[0]['price']) / 6  # avg daily change
    prediction = []
    pred_price = last_price
    for i in range(1, 5):
        pred_price = pred_price + momentum * random.uniform(0.6, 1.2)
        prediction.append({
            'date': (today + timedelta(days=i)).strftime('%d %b'),
            'price': round(max(pred_price, base * 0.7))
        })

    # --- Step 5: Mandi comparison (real records first, fallback generated) ---
    mandi_comparison = []
    seen = set()
    if real_records:
        for r in real_records[:8]:
            market = r.get('market', '')
            if market and market not in seen:
                seen.add(market)
                mp = float(r.get('modal_price', base))
                mandi_comparison.append({
                    'market': market,
                    'modal_price': round(mp),
                    'min_price': round(float(r.get('min_price', mp * 0.93))),
                    'max_price': round(float(r.get('max_price', mp * 1.07))),
                })

    # Fill remaining slots from known markets if needed
    for market in fallback_markets:
        if market not in seen and len(mandi_comparison) < 5:
            mp = round(base * random.uniform(0.92, 1.08))
            mandi_comparison.append({
                'market': market,
                'modal_price': mp,
                'min_price': round(mp * 0.93),
                'max_price': round(mp * 1.07),
            })
    mandi_comparison.sort(key=lambda x: x['modal_price'], reverse=True)
    mandi_comparison = mandi_comparison[:5]

    # --- Step 6: SELL / WAIT logic ---
    avg_pred = sum(p['price'] for p in prediction) / len(prediction)
    week_change_pct = round(((last_price - trend[0]['price']) / trend[0]['price']) * 100, 1)

    if avg_pred > last_price * 1.03:
        decision = 'WAIT'
        reason = f'Prices expected to rise ~₹{round(avg_pred - last_price)}/q in next 4 days.'
    elif week_change_pct < -5:
        decision = 'SELL'
        reason = f'Prices fell {abs(week_change_pct)}% this week — sell before further decline.'
    else:
        decision = 'SELL'
        reason = 'Prices stable. Good time to sell and avoid storage costs.'

    return jsonify({
        'commodity': commodity.title(),
        'image': CROP_IMAGES.get(commodity_key) or CROP_IMAGES.get(commodity) or CROP_IMAGES['default'],
        'current_price': last_price,
        'trend': trend,
        'prediction': prediction,
        'mandi_comparison': mandi_comparison,
        'decision': decision,
        'reason': reason,
        'week_change_pct': week_change_pct,
        'source': 'live' if real_records else 'estimated'
    })

@app.route('/mandi', methods=['GET'])
def get_mandi_prices():
    commodity = request.args.get('commodity', '')
    state = request.args.get('state', '')
    
    try:
        params = {'api-key': os.getenv('DATA_GOV_KEY'), 'format': 'json', 'limit': '50'}
        if commodity:
            params['filters[commodity]'] = commodity
        if state:
            params['filters[state]'] = state
        
        response = requests.get(
            'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070',
            params=params, timeout=5
        )
        data = response.json()
        
        if data.get('records'):
            records = [{
                'commodity': r.get('commodity', ''),
                'market': r.get('market', ''),
                'state': r.get('state', ''),
                'min_price': float(r.get('min_price', 0)),
                'max_price': float(r.get('max_price', 0)),
                'modal_price': float(r.get('modal_price', 0)),
                'date': r.get('arrival_date', '')
            } for r in data['records']]
            return jsonify({'records': records, 'source': 'live'})
    except Exception:
        pass
    
    filtered = MANDI_FALLBACK
    if commodity:
        filtered = [r for r in filtered if commodity.lower() in r['commodity'].lower()]
    if state:
        filtered = [r for r in filtered if state.lower() in r['state'].lower()]
    
    return jsonify({'records': filtered or MANDI_FALLBACK, 'source': 'fallback'})

# ── ML Research Routes ───────────────────────────────────────────────────────
import sys as _sys
from pathlib import Path as _Path
_sys.path.insert(0, str(_Path(__file__).resolve().parents[1]))

@app.route('/ml/analyze', methods=['POST'])
def ml_analyze():
    if 'image' not in request.files:
        return jsonify({'error': 'No image provided'}), 400

    file = request.files['image']
    crop_context = request.form.get('crop', '')
    weather_context = request.form.get('weather', '{}')
    user_query = request.form.get('query', 'What disease does this crop have and how should I treat it?')

    try:
        from PIL import Image as PILImage
        import io
        pil_image = PILImage.open(io.BytesIO(file.read())).convert('RGB')
    except Exception as e:
        return jsonify({'error': f'Cannot read image: {e}'}), 400

    try:
        from ml.inference_engine import run_ml_inference
        ml_result = run_ml_inference(pil_image)
    except Exception as e:
        ml_result = {'ml_available': False, 'message': str(e)}

    retrieved_docs = []
    rag_context = ''
    try:
        from ml.rag.retriever import retrieve, format_context
        query_for_rag = f"{ml_result.get('disease', '')} {crop_context} {user_query}"
        retrieved_docs = retrieve(query_for_rag)
        rag_context = format_context(retrieved_docs)
    except Exception:
        pass

    disease = ml_result.get('disease', 'Unknown')
    confidence = ml_result.get('confidence', 0)
    uncertain = ml_result.get('uncertain', True)
    uncertainty_note = "\n WARNING: Model confidence is low. Provide general guidance and ask for a clearer image." if (uncertain or not ml_result.get('ml_available')) else ''

    prompt = f"""You are KisanCare AI, an expert agricultural assistant.

ML Model Diagnosis: {disease} (confidence: {confidence:.0%})
Crop Context: {crop_context or 'Not specified'}
Weather: {weather_context}
{uncertainty_note}

Agricultural Evidence from Knowledge Base:
{rag_context if rag_context else 'No specific evidence retrieved.'}

User Query: {user_query}

Based on the ML diagnosis and agricultural evidence above, provide:
**Diagnosis:** (confirm or note uncertainty)
**Probable Cause:**
**Treatment:**
- Step 1
- Step 2
**Prevention:**
- Tip 1
**7-Day Action Plan:**
- Day 1-2:
- Day 3-4:
- Day 5-7:
**Estimated Cost:** Rs"""

    llm_reply = ''
    try:
        resp = requests.post(
            'https://api.groq.com/openai/v1/chat/completions',
            headers={'Authorization': f'Bearer {GROQ_API_KEY}', 'Content-Type': 'application/json'},
            json={
                'model': 'llama-3.3-70b-versatile',
                'messages': [
                    {'role': 'system', 'content': 'You are an expert agricultural AI. Ground your answers in the provided evidence.'},
                    {'role': 'user', 'content': prompt}
                ],
                'max_tokens': 1500
            },
            timeout=30
        )
        llm_reply = resp.json()['choices'][0]['message']['content']
    except Exception as e:
        llm_reply = f'LLM unavailable: {e}'

    return jsonify({
        'ml_result': ml_result,
        'retrieved_evidence': [{'source': d['source'], 'topic': d['topic'], 'score': d['score']} for d in retrieved_docs],
        'llm_recommendation': llm_reply,
        'pipeline': 'quality_gate -> ml_model -> uncertainty -> gradcam -> rag -> llama'
    })


if __name__ == '__main__':
    debug_mode = os.getenv('FLASK_DEBUG', 'false').lower() == 'true'
    port = int(os.getenv('PORT', '5001'))
    app.run(debug=debug_mode, port=port)
