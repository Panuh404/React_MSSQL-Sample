import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import sql from 'mssql';

// Initializes an Express application and sets up middleware
const aplication = express();
aplication.use(cors());
aplication.use(express.json());

const sqlConfiguration = {
    user:       process.env.DB_USER,
    password:   process.env.DB_PASS,
    database:   process.env.DB_NAME,
    server:     process.env.DB_HOST,
    port:       Number(process.env.DB_PORT || 1433),
    options: {
        encrypt: false,
        trustServerCertificate: true,
    },
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 }
};

// Create pool conection to database and connect
const pool = new sql.ConnectionPool(sqlConfiguration);
const poolConnect = pool.connect();

async function query(fn) { 
    await poolConnect;
    const request = pool.request();
    return fn(request);
}

// **********
// ** CRUD **
// **********

// LIST ALL
aplication.get("/api/items", async (req, res) => {
    try {
        const result = await query(r => r.query("SELECT Id, Name, Description, CreatedAt FROM dbo.Items ORDER BY Id DESC;"));
        res.json(result.recordset);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch items" });
    }
});


// CREATE
aplication.post("/api/items", async (req, res) => {
    const { Name, Description } = req.body;
    if (!Name) return res.status(400).json({ error: "Name is required" });

    try {
        const result = await query(r => 
            r.input("name", sql.NVarChar(100), Name)
             .input("description", sql.NVarChar(sql.MAX), Description ?? null)
             .query("INSERT INTO dbo.Items (Name, Description) OUTPUT INSERTED.* VALUES (@name, @description);")
        );
        res.status(201).json(result.recordset[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to create item" });
    }
});

// UPDATE
aplication.put("/api/items/:id", async (req, res) => {
    const id = Number(req.params.id);
    const { Name, Description } = req.body ?? {};
    console.log('PUT /api/items', { rawId: req.params.id, id, Name, Description });

    if (!Number.isInteger(id) || id <= 0) return res.statuys(400).json({ error: "Invalid ID" });
    if (!Name) return res.status(400).json({ error: "Name is required"});

    try {
        const result = await query(r =>
            r.input("id", sql.Int, id)
             .input("name", sql.NVarChar(100), Name)
             .input("desc", sql.NVarChar(sql.MAX), Description ?? null)
             .query("UPDATE dbo.Items Set Name = @name, Description = @desc OUTPUT INSERTED.Id, INSERTED.Name, INSERTED.Description, INSERTED.CreatedAt WHERE Id = @id;")
        );
        if (result.recordset.length === 0 ) return res.status(404).json({ error: "Item not found" });
        res.json(result.recordset[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to update item" });
    }
});

// DELETE
aplication.delete("/api/items/:id", async (req, res) => {
    const id = Number(req.params.id);

    try {
        const result = await query(r => 
            r.input("id", sql.Int, id)
             .query("DELETE FROM dbo.Items WHERE Id = @id; SELECT @@ROWCOUNT AS affectedRows;")
        );
        if (result.recordset[0].affectedRows === 0) return res.status(404).json({ error: "Item not found" });
        res.status(204).end();
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to delete item" });
    }
});

const PORT = process.env.PORT || 5179;
aplication.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));