const express = require("express");
const cors = require("cors");
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Import routes
const creditsRoute = require("./routes/credits");

// Use routes
app.use("/api/credits", creditsRoute);

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
