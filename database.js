const DB_NAME = "MyAttendanceDB";
const DB_VERSION = 1;

let database;

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = event => {
            const db = event.target.result;

            if (!db.objectStoreNames.contains("profile")) {
                db.createObjectStore("profile", {
                    keyPath: "id"
                });
            }

            if (!db.objectStoreNames.contains("attendance")) {
                const store = db.createObjectStore("attendance", {
                    keyPath: "id",
                    autoIncrement: true
                });

                store.createIndex("date", "date", {
                    unique: false
                });

                store.createIndex("subject", "subject", {
                    unique: false
                });
            }

            if (!db.objectStoreNames.contains("settings")) {
                db.createObjectStore("settings", {
                    keyPath: "id"
                });
            }
        };

        request.onsuccess = () => {
            database = request.result;
            resolve(database);
        };

        request.onerror = () => reject(request.error);
    });
}

async function saveData(storeName, data) {
    const db = database || await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readwrite");

        transaction.objectStore(storeName).put(data);

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}

async function getAllData(storeName) {
    const db = database || await openDatabase();

    return new Promise((resolve, reject) => {
        const request = db
            .transaction(storeName, "readonly")
            .objectStore(storeName)
            .getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function getData(storeName, id) {
    const db = database || await openDatabase();

    return new Promise((resolve, reject) => {
        const request = db
            .transaction(storeName, "readonly")
            .objectStore(storeName)
            .get(id);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function deleteData(storeName, id) {
    const db = database || await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readwrite");

        transaction.objectStore(storeName).delete(id);

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
                                              }
