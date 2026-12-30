# POS

A till for a small shop: sell, count stock, and keep track of who still owes you.

**Try it:** https://bredan-nduko.vercel.app/demo/pos/ (a demo shop that runs in your browser)

## What it does

- **Sell.** Tap items to add them, take cash or sell on credit. Stock goes down by itself, and you can't sell more than you have.
- **Stock.** Prices, costs, quantities, and a warning when something runs low.
- **Customers and credit.** Who owes what, part payments, and debts that are paid off.
- **Reports.** Today's sales and profit, the last seven days, and a CSV of every sale.

Built with React (Vite) and Django REST framework, with SQLite for storage.

## Run it

You need Python 3.10 or newer and Node 20.19 or newer.

```bash
# 1. Server
cd server
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser  # the account you sign in with
python manage.py runserver

# 2. App, in a second terminal
cd client
npm install
npm run dev
```

Open http://localhost:5173 and sign in.

`npm run dev:demo` starts the version with sample data and no server.

## Tests

```bash
cd server && python manage.py test
```

## Putting it online

Set the values in `server/.env.example` on your host (the server won't start without a `SECRET_KEY`
when `DEBUG=0`), and `VITE_API_URL` when you build the client.
