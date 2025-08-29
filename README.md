# SightRisk - AI-Powered Diabetic Retinopathy Detection

This is a Next.js application built in Firebase Studio that provides a platform for screening and analyzing Diabetic Retinopathy from fundus images. It uses AI for analysis and Firestore for data storage.

## Getting Started

Follow these instructions to get the project running on your local machine for development and testing purposes.

### Prerequisites

You need to have [Node.js](https://nodejs.org/) (version 18 or later) and npm installed on your computer. You can download them from the official website.

### 1. Install Dependencies

Once you have the project files, navigate to the root directory of the project in your terminal and run the following command to install all the required packages:

```bash
npm install
```

### 2. Set Up Environment Variables

The application uses Google's Gemini model for its AI features, which requires an API key.

1.  Create a new file named `.env` in the root of your project.
2.  Open the `.env` file and add the following line:

    ```
    GEMINI_API_KEY=YOUR_API_KEY_HERE
    ```

3.  Replace `YOUR_API_KEY_HERE` with your actual Gemini API key. You can get a free API key from [Google AI Studio](https://aistudio.google.com/app/apikey).

### 3. Firebase Setup

The application is pre-configured to use Firebase for its database (Firestore). While the provided configuration will work for initial testing, it's highly recommended you create your own Firebase project for a production environment.

1.  Go to the [Firebase Console](https://console.firebase.google.com/).
2.  Create a new Firebase project.
3.  In your project, go to **Build > Firestore Database** and create a new database. Start in **test mode** for easy setup (you can secure it with Security Rules later).
4.  Navigate to **Project Settings** (the gear icon) and in the "General" tab, scroll down to "Your apps".
5.  Click the web icon (`</>`) to create a new Web App.
6.  Copy the `firebaseConfig` object provided and replace the existing one in `src/lib/firebase.ts`.

### 4. Run the Development Server

Now you are ready to start the application. Run the following command in your terminal:

```bash
npm run dev
```

This will start the Next.js development server, typically on port 9002. You can now open your browser and navigate to `http://localhost:9002` to see the application running.
