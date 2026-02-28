# secure websocket robbery tracker poc

this poc demonstrates a secure architectural pattern for authenticating ws connections between a nextjs and a python backend using short-lived shared-secret HMAC tokens

## flow
both the nextjs server and the python ws server share a common secret key (stored securely in the environment, never exposed to the client)

1. the challenge: the user visits the frontend and must complete an interactive challenge (captcha)
2. token generation (nextjs server action): upon solving the captcha the proof is sent to the nextjs backend, where it validates the captcha and generates a 5min jwt using the shared secret via HS256 (HMAC SHA256) and sends the token to the client
3. ws connection: the nextjs client opens a ws connection to the python backend, passing the tokens
4. validation: the backend decodes and verifies the token. it implements a slop period (grace period) of 30sec so the tokens generated at `4:59` dont instantly drop the connection upon transit
5. streaming: if valid the python backend streams real-time tracker data (mock)
6. disconnection: if the ws conn drops, the token is cleared from client state requiring a new captcha solve to reconnect.

## setup instructions

1. configure the environment
create a .env into `frontend/` and `backend/` with the same secret:
```env
SECRET=top_secret
```

2. run the python backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

the backend will run on ws://localhost:8000/ws

3. run the nextjs frontend
```bash
cd frontend
npm i
npm run dev
```

4. test it
open the browser at https://localhost:3000 and click the "Mock: Solve captcha" button to generate the token and watch the live tracker data stream in, and use "Force disconnect" to test the reconnection requirement

# how this solves the botting/scraping problem
## the problem
attackers can use automated scripts or headless browsers like puppeteer or custom ws clients to bypass the website UI and directly scrape the live tracker endpoints. they use this this real-time data to automatically hop into servers and abuse ingame stuff (eg. auto-robbing). standard mitigations like ip banning or browser cookies are ineffective because attackers can easily hide via vpns or clear their cookies or use alts.

# solution (this poc)
1. gatekeeping via human verification (captcha)
instead of leaving the ws endpoint open to the public, the server demands a cryptographic token to establish a connection. the only way to get this token is by passing a server-validated captcha. because modern captchas like reCAPTCHA are highly effective at detecting headless browsers and automated scripts, botting the endpoint becomes very difficult.

2. cryptographic proof (no forgery)
if a client tries to guess or forge a token, the python server will reject it because it lacks the secret signature. because the token generation happens **strictly** at the nextjs server the attacker never sees the secret key and cannot generate their own valid tokens.

3. short-lived access defeats token theft
an attacker might try to act as a human by going to the site and solving the captcha then copying the generated token from the network tab and paste it into their scripts, but:
- without expiration: the attacker could use that token to run their scraper forever
- with this architecture (5min expiration): the token becomes completely useless after 5 minutes. the ws connection drops, and the attacker is forced to manually solve another captcha to get a new token. this completely ruins the automated botting aspect of their cheats

4. maximum connection lifetime (defeating afk ws conns and also saving egress)
the websockets are persistent, so if a serevr only checks the auth token during the initial handshake, an attacker could manually solve their captcha once, and connect their bots and keep the connectin alive indefinitely, even after the 5min token has expired technically.
this is fixed by the python backend forcing a maximum connection lifetime (30mins). the server tracks how long the socket has been open. once the 30min mark is reached, the server forcefully closes the websocket. because old token is now expired, the frontend ui resets and forces the user to solve a new captcha to resume their tracker feed.

# improving this
one possible drawback i can think of this is the friction for a real user. for this i recommend implementing a trust-based system (via ML or heuristics) and automatically giving them the token without a captcha, however that is beyond the scope of this poc.
