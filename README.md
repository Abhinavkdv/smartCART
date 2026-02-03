# SmartCART

AI-powered price comparison app for Indian e-commerce. Compare prices across Amazon, Flipkart, and other stores instantly.

## Features

- AI-powered product search using Groq LLM
- Real-time price comparison across multiple stores
- Product ratings and reviews summary
- Smart category suggestions
- Beautiful dark theme UI

## Tech Stack

- React Native with Expo
- TypeScript
- NativeWind (TailwindCSS)
- Groq API (Llama 3.3 70B)
- SerpAPI for product images

## Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/smartCART.git
   cd smartCART
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your `.env` file:
   ```bash
   cp .env.example .env
   ```

4. Add your API keys to `.env`:
   - Get Groq API key (FREE): https://console.groq.com/keys
   - Get SerpAPI key (100 free/month): https://serpapi.com/

5. Start the app:
   ```bash
   npm start
   ```

## Build APK

```bash
eas build -p android --profile preview
```

## Screenshots

<p align="center">
  <img src="screenshots/ss1.png" width="200" />
  <img src="screenshots/ss2.png" width="200" />
  <img src="screenshots/ss3.png" width="200" />
</p>

## License

MIT
