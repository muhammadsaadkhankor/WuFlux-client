const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
const cors = require('cors');
const app = express();

app.use(bodyParser.json());
app.use(cors());  

app.post('/chat', async (req, res) => {
    const userMessage = req.body.message;
    const apiToken = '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'; 

    try {
        const headers = {
            'Authorization': `Bearer ${apiToken}`,
            'Content-Type': 'application/json'
        };
        console.log('Headers:', headers); 

        const response = await axios.post(
            'https://api-inference.huggingface.co/models/gpt2',
            { inputs: userMessage },
            { headers: headers }
        );

        const botMessage = response.data[0].generated_text;
        res.json({ message: botMessage });
    } catch (error) {
        console.error('Error calling Hugging Face API:', error.response ? error.response.data : error.message);
        res.status(500).json({ message: 'Error processing your request' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
