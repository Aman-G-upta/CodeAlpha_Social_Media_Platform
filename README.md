# CodeAlpha_SocialMediaPlatform (Circle)
MERN social app: register/login (JWT), profiles with bio, posts, comments, likes, follow, following feed.

## Run (Node 18+ and MongoDB, local or Atlas)
Terminal 1:
    cd server
    npm install
    cp .env.example .env    # Windows: copy .env.example .env  (then set JWT_SECRET)
    npm run dev
Terminal 2:
    cd client
    npm install
    npm run dev
Open http://localhost:5173
