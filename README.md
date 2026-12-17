# 🎁 GiftGenie – AI-Powered Gift Recommendation Platform

## 📌 Overview

GiftGenie is an AI-powered personalized gift recommendation platform designed to help users discover meaningful and suitable gifts for their loved ones.

Users can explore gift ideas based on their budget, occasion, recipient, and personal preferences. By combining Artificial Intelligence with online product search, GiftGenie provides relevant gift suggestions and helps users find products that match their requirements.

The platform integrates Google Gemini AI for intelligent gift recommendation assistance and SerpApi Google Shopping for discovering products from online stores.

## ✨ Key Features

- **AI Gift Recommendations:** Get personalized gift suggestions using Google Gemini AI.
- **Budget-Based Suggestions:** Discover gifts according to your preferred budget.
- **Occasion-Based Filtering:** Find gifts for birthdays, anniversaries, festivals, and other occasions.
- **Recipient-Based Recommendations:** Explore gifts based on relationships and recipients.
- **Product Catalogue:** Browse available products stored in the MySQL database.
- **Google Shopping Integration:** Discover additional products through SerpApi.
- **Wishlist:** Save your favourite products for later.
- **User Authentication:** Sign up and log in securely.
- **User Profile:** View and manage profile information.
- **Password Recovery:** Reset your password through the password recovery functionality.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| CSS | User interface styling |
| Python | Backend programming |
| Flask | REST API development |
| MySQL | Database management |
| Google Gemini AI | AI-powered gift recommendations |
| SerpApi | Google Shopping product search |
| Git & GitHub | Version control and project hosting |

## 🏗️ Project Architecture

```text
GiftGenie/
│
├── frontend/
│   ├── public/
│   └── src/
│
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── database.py
│   └── requirements.txt
│
├── .gitignore
└── README.md
```

## ⚙️ Application Workflow

1. Users sign up or log in to GiftGenie.
2. Users enter their gift requirements and preferences.
3. The React frontend sends requests to the Flask backend.
4. Flask retrieves matching products from MySQL.
5. SerpApi searches Google Shopping for additional products.
6. Google Gemini AI helps generate personalized recommendation explanations.
7. Users explore suggestions and save suitable products to their wishlist.

## 🚀 Project Goal

The goal of GiftGenie is to simplify gift selection by combining AI-powered assistance, personalized preferences, and online product discovery in one platform.

## 🔐 Security

- API keys and sensitive credentials are stored in environment variables.
- Passwords are stored using password hashing.
- JWT-based authentication protects authorized API routes.
- Sensitive configuration files are excluded from version control.

## 👩‍💻 Developer
## 📸 Application Screenshots

### Login Page
![Login](screenshots/login.png)

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Find Gifts
![Find Gifts](screenshots/find-gifts.png)

### Occasions
![Occasions](screenshots/occasions.png)

### Wishlist
![Wishlist](screenshots/wishlist.png)

### AI Gift Assistant
![AI Assistant](screenshots/ai-assistant.png)

Developed as an AI-powered full-stack web application using React, Flask, MySQL, and Generative AI.

---

**GiftGenie – Making Every Gift Meaningful! 🎁**
