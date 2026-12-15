# TradeWise — Smart Trading Management & P&L Analytics

A beginner-friendly full-stack trading journal built with HTML, CSS, JavaScript, Supabase Auth, PostgreSQL, and Chart.js.

## Features

- Email sign-up and login using Supabase Auth
- User-specific trade records protected by PostgreSQL Row Level Security (RLS)
- Add LONG and SHORT trades
- Record open positions or enter an exit price for a closed trade
- Close open trades later
- Delete trades
- Realized net P&L after recorded fees
- Win rate and open-position summary
- Monthly P&L bar chart and trade-outcome doughnut chart
- Search and filter trade history
- Export trade history to CSV
- Responsive dark dashboard

## 1. Open in VS Code

1. Download and extract `smart-trading-management.zip`.
2. Open VS Code.
3. Select **File → Open Folder**.
4. Choose the extracted `smart-trading-management` folder.
5. In the Explorer, you should see `index.html`, `css`, `js`, and `supabase`.

## 2. Create your Supabase project

1. Visit https://supabase.com/ and sign in.
2. Create a new project.
3. Open **SQL Editor → New query**.
4. Open `supabase/schema.sql` in VS Code.
5. Copy all SQL into Supabase SQL Editor and click **Run**.
6. In **Project Settings → API Keys**, copy the Project URL and the publishable key (often labelled `anon` on older projects).

## 3. Add your Supabase keys

1. Open `js/supabase.js`.
2. Replace `PASTE_YOUR_SUPABASE_PROJECT_URL_HERE` with your project URL.
3. Replace `PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY_HERE` with your publishable key.
4. Save the file.

Only use the publishable/anon key in browser code. **Never use a service_role key or secret key in this project.** RLS policies protect the user's records.

## 4. Run the website

Recommended:
1. In VS Code, open Extensions (Ctrl+Shift+X).
2. Search for **Live Server** by Ritwick Dey and install it.
3. Right-click `index.html`.
4. Select **Open with Live Server**.
5. The website opens in your browser, usually at `http://127.0.0.1:5500`.

You can also use the VS Code integrated terminal:
- Windows: open Terminal → New Terminal
- Run `python -m http.server 5500`
- Open `http://localhost:5500` in your browser

## 5. Test the app

1. Create an account using your email and a password of at least 6 characters.
2. If email confirmation is enabled, confirm your email before logging in.
3. Log in.
4. Add a trade with an exit price to save it as CLOSED, or leave exit price blank to save it as OPEN.
5. Close an OPEN trade later using the Close action in the history table.
6. Check the dashboard, filters, charts, and CSV export.

## P&L formula

LONG: `(exit price - entry price) × quantity - fees`

SHORT: `(entry price - exit price) × quantity - fees`

Only CLOSED trades contribute to realized P&L. Open positions are excluded. This is a learning project and does not connect to a broker or provide live market prices, tax calculations, or investment advice.

## Project structure

```text
smart-trading-management/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── supabase.js
│   └── app.js
└── supabase/
    └── schema.sql
```

## Troubleshooting

- **"Add your Supabase URL..."**: check the two values in `js/supabase.js`, then refresh.
- **Invalid API key**: copy the publishable key from the correct Supabase project.
- **relation public.trades does not exist**: run `supabase/schema.sql` in SQL Editor.
- **Email not confirmed**: click the confirmation link in your email, or adjust email confirmation settings for local testing.
- **Permission denied / row-level security**: make sure the schema SQL ran successfully and you are logged in.
- **Charts do not load**: check your internet connection because Supabase JS, Chart.js and Google Fonts are loaded from CDNs.
