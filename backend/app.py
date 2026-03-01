# -*- coding: utf-8 -*-
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
import requests
import base64
import json
from datetime import datetime

load_dotenv()

app = Flask(__name__)
CORS(app)

GROQ_API_KEY = os.getenv('GROQ_API_KEY')
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
GOOGLE_API_KEY = os.getenv('GOOGLE_API_KEY')  # Free Gemini Vision
OPENWEATHER_API_KEY = os.getenv('OPENWEATHER_API_KEY', 'demo')

users_db = {}
conversation_history = {}

@app.route('/')
def home():
    return "KisanCare AI Backend Running"

@app.route('/auth/register', methods=['POST'])
def register():
    data = request.json
    email = data.get('email')
    
    if not email or not data.get('password'):
        return jsonify({'success': False, 'error': 'Email and password required'}), 400
    
    if email in users_db:
        return jsonify({'success': False, 'error': 'Email already registered'}), 400
    
    user_id = str(len(users_db) + 1)
    user_data = {
        'id': user_id,
        'email': email,
        'password': data.get('password'),
        'name': data.get('name'),
        'role': data.get('role'),
        'location': data.get('location'),
        'latitude': data.get('latitude'),
        'longitude': data.get('longitude'),
        'primaryCrop': data.get('primaryCrop'),
        'landSize': data.get('landSize'),
        'createdAt': datetime.now().isoformat()
    }
    
    users_db[email] = user_data
    user_response = {k: v for k, v in user_data.items() if k != 'password'}
    
    return jsonify({'success': True, 'user': user_response})

@app.route('/auth/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    
    if not email or not password:
        return jsonify({'success': False, 'error': 'Email and password required'}), 400
    
    user = users_db.get(email)
    
    if not user or user['password'] != password:
        return jsonify({'success': False, 'error': 'Invalid email or password'}), 401
    
    user_response = {k: v for k, v in user.items() if k != 'password'}
    return jsonify({'success': True, 'user': user_response})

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
                
                # Google Gemini Vision API
                response = requests.post(
                    f'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={GOOGLE_API_KEY}',
                    headers={'Content-Type': 'application/json'},
                    json={
                        'contents': [{
                            'parts': [
                                {'text': prompt},
                                {'inline_data': {'mime_type': 'image/jpeg', 'data': image_b64}}
                            ]
                        }]
                    },
                    timeout=30
                )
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
            
            messages = [{'role': 'system', 'content': 'You are KisanCare AI, an expert agricultural pathologist specializing in Indian crop diseases. Provide detailed, practical advice in simple language. If user asks in Hindi/Hinglish, respond in both English and Hindi. Be empathetic and supportive to farmers.'}]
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
        
        # Convert markdown to HTML-like format
        analysis = analysis.replace('**', '<strong>').replace('**', '</strong>')
        analysis = analysis.replace('\n\n', '</p><p>')
        analysis = analysis.replace('\n- ', '<li>').replace('\n', '<br>')
        analysis = f'<p>{analysis}</p>'
        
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

{f'User Question: {question}' if question else ''}

If NOT a crop image, explain what you see."""
            
            response = requests.post(
                f'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={GOOGLE_API_KEY}',
                headers={'Content-Type': 'application/json'},
                json={
                    'contents': [{
                        'parts': [
                            {'text': prompt},
                            {'inline_data': {'mime_type': 'image/jpeg', 'data': image_b64}}
                        ]
                    }]
                },
                timeout=30
            )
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

{f'User Question: {question}' if question else ''}

If this is NOT a crop/plant image, politely explain what you see and ask for a crop image."""
            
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
- Symptoms?
- Which part affected?

{f'Question: {question}' if question else ''}"""
            
            response = requests.post(
                'https://api.groq.com/openai/v1/chat/completions',
                headers={'Authorization': f'Bearer {GROQ_API_KEY}', 'Content-Type': 'application/json'},
                json={
                    'model': 'llama-3.3-70b-versatile',
                    'messages': [
                        {'role': 'system', 'content': 'You are an agricultural expert.'},
                        {'role': 'user', 'content': prompt}
                    ]
                },
                timeout=30
            )
        
        result = response.json()
        
        # Handle Google Gemini response
        if GOOGLE_API_KEY and 'candidates' in result:
            reply = result['candidates'][0]['content']['parts'][0]['text']
        elif 'error' in result:
            return jsonify({'error': f"API Error: {result['error'].get('message', 'Unknown error')}"}), 500
        else:
            reply = result['choices'][0]['message']['content']
        
        return jsonify({
            'reply': reply,
            'analysis': {'status': 'analyzed', 'type': 'crop_disease_detection'}
        })
    
    except Exception as e:
        return jsonify({'error': f'Image analysis failed: {str(e)}'}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5001)
