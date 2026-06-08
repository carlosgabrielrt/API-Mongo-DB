
import { MongoClient } from 'mongodb';

const URI = 'mongodb://TrabalhoBD:teste01@ac-3cahljl-shard-00-00.z56cdee.mongodb.net:27017,ac-3cahljl-shard-00-01.z56cdee.mongodb.net:27017,ac-3cahljl-shard-00-02.z56cdee.mongodb.net:27017/?ssl=true&replicaSet=atlas-12uprs-shard-0&authSource=admin&appName=Cluster0';
const DB_NAME = 'pesquisaUlbra';

let clientPromise;

export function getClient() {
if (!clientPromise) {
const client = new MongoClient(URI, {
serverSelectionTimeoutMS: 8000,
});
clientPromise = client.connect();
}
return clientPromise;
}

export async function getDb() {
const client = await getClient();
return client.db(DB_NAME);
}

async function closeDb() {
if (clientPromise) {
const client = await clientPromise;
await client.close();
clientPromise = null;
}
}

export default { getDb, closeDb};

