const express = require('express');
const fs = require('fs');
const path = require('path');
require('dotenv').config(); // Wczytuje zmienne środowiskowe z pliku .env

// Klucz tajny Stripe pobierany z pliku .env
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const app = express();
const PORT = 3000;

// Middleware do serwowania plików statycznych (HTML, CSS, JS, obrazy)
app.use(express.static(path.join(__dirname)));

// Middleware do parsowania ciała żądania w formacie JSON
app.use(express.json());

// Endpoint do zapisu zamówienia
app.post('/save-order', (req, res) => {
    const newOrder = req.body;

    fs.readFile('orders.json', 'utf8', (err, data) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: 'Error reading orders file' });
        }

        const orders = JSON.parse(data);
        orders.push(newOrder);

        fs.writeFile('orders.json', JSON.stringify(orders, null, 2), (err) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ message: 'Error writing to orders file' });
            }
            
            res.status(200).json({ message: 'Order saved successfully' });
        });
    });
});

// Endpoint do serwowania głównego pliku index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Endpoint do tworzenia sesji płatności Stripe
app.post('/create-checkout-session', async (req, res) => {
    try {
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card', 'blik'],
            line_items: [
                {
                    price_data: {
                        currency: 'pln',
                        product_data: {
                            name: 'Konto MC JAVA & BEDROCK',
                            images: [`${req.protocol}://${req.get('host')}/premiumicon.png`],
                        },
                        unit_amount: 6999, // Cena w groszach (69.99 PLN)
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: `${req.protocol}://${req.get('host')}/success.html`, // Strona po udanej płatności
            cancel_url: `${req.protocol}://${req.get('host')}/cancel.html`,   // Strona po anulowaniu
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error('Stripe error:', error);
        res.status(500).json({ error: { message: error.message } });
    }
});


app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
});