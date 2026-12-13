# Air Fry Tool

## Overview
Air Fry Tool is a modern web application that helps users find the perfect air fryer cooking times, temperatures, and tips for a wide variety of foods. Instantly get results by uploading a photo, taking a picture, or typing (or speaking) the food name. The app also provides menu ideas, estimated calories, drink pairings, and a rich info page about air frying.

## Features
- **Camera Functionality**: Take a photo of your food using your device's camera.
- **Image Upload**: Upload images of food items for instant identification.
- **Type or Speak Food Name**: Enter food names manually or use the built-in microphone for speech-to-text.
- **Smart Results**: Get cooking time, temperature, menu ideas, estimated calories, a safe inside temperature, and drink pairings for your food.
- **Clear Answers**: A short guidance line says when to flip or shake, and a timer counts the cook down.
- **Timer**: Start a timer for the recommended cooking time. Add or subtract minutes while it runs, and watch the progress bar.
- **Built-in Cookbook**: about 210 foods in 14 groups (chicken, beef, pork and lamb, sausages, fish, potatoes, vegetables, fruit, bread, frozen, vegetarian, breakfast, nuts, desserts) answer at once, with no wait. Open the cookbook button to browse or search it. The time follows the amount and the state you pick.
- **Quick Picks**: Tap a common food to get its time and temperature in one touch.
- **°C / °F Toggle**: Show the cooking temperature in Celsius or Fahrenheit. Your choice is saved.
- **Recent & Favorite Foods**: Quickly access your history and favorite foods.
- **Share**: Share your results via Facebook, WhatsApp, or copy to clipboard.
- **Accessibility**: Fully accessible with keyboard navigation and screen reader support.
- **Dark/Light Mode**: Beautiful dark and light themes, with a toggle in the header. Your preference is saved for future visits.
- **Info Page**: Learn about air frying, best practices, tips, a cheat sheet, and more on the `/airfryer-info` page.
- **Responsive Design**: Works seamlessly on desktop and mobile devices.

## Technologies Used
- Next.js (React framework)
- TypeScript
- Tailwind CSS (for styling)
- Web APIs (camera, speech recognition, notifications)
- Shadcn/ui component library

## Getting Started
1. Clone the repo: `git clone https://github.com/Hudmebac/airfry.git`
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Key

The app uses a Google Gemini key for photos and for foods that are not in the cookbook. The cookbook answers work without a key.

- **On your machine:** put the key in a local `.env` file as `GOOGLE_GENAI_API_KEY=your-key-here`. Git ignores this file. Do not commit it.
- **On the live site:** put the same name in Netlify under **Site configuration → Environment variables**.
- **Never** put the key in the code, in `.env.example`, or in a commit.

## Author
- Craig Heggie

## Live Demo
- [https://airfry.netlify.app/](https://airfry.netlify.app/)

---

© {year} Craig Heggie. All rights reserved.
