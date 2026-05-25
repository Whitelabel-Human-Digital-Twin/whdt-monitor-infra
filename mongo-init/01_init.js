// Initialize whdt collections on first container start.
// Runs once when the data volume is empty; subsequent starts skip this.

const dbName = process.env.MONGO_INITDB_DATABASE || 'whdt';
db = db.getSiblingDB(dbName);

// Time-series collection for property observations.
db.createCollection("observations", {
  timeseries: {
    timeField: "timestamp",
    metaField: "meta",
    granularity: "seconds"
  }
});

// Standard collections for HDT specifications.
db.createCollection("hdt");
db.createCollection("models");
db.createCollection("properties");

print(`whdt collections initialized in '${dbName}': observations (time-series), hdt, models, properties`);
