# Troubleshooting

- **`npm` is not recognized**: install Node.js LTS, close VS Code and reopen it, then run `node -v` and `npm -v`.
- **Port 3000 is already in use**: stop the other server or change `PORT=3001` in `.env`, then open `http://localhost:3001`.
- **Database/module error after install**: use Node.js LTS (20 or newer), run `npm install` again, then `npm run seed`.
- **Admin login does not work**: run `npm run seed`; use `admin@shopeasy.com` and `Admin@123` exactly.
- **Page opens but API fails**: ensure `npm start` is still running and use the same `localhost` port printed in the terminal.
- **Product image missing**: images use external URLs; test with an internet connection or replace the image URL in the admin dashboard.
