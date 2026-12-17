// =====================================
// MY ATTENDANCE - DATABASE
// =====================================

const DB_NAME = "MyAttendanceDB";
const DB_VERSION = 2;

let database;

// =====================================
// SUBJECTS
// =====================================

const SUBJECTS = [
    {
        code: "BP-301T",
        name: "BP-301T",
        type: "Theory",
        duration: 1
    },
    {
        code: "BP-302T",
        name: "BP-302T",
        type: "Theory",
        duration: 1
    },
    {
        code: "BP-303T",
        name: "BP-303T",
        type: "Theory",
        duration: 1
    },
    {
        code: "BP-304T",
        name: "BP-304T",
        type: "Theory",
        duration: 1
    },
    {
        code: "BP-304",
        name: "BP-304",
        type: "Theory",
        duration: 1
    },
    {
        code: "BP-305",
        name: "BP-305",
        type: "Practical",
        duration: 3
    },
    {
        code: "BP-306P",
        name: "BP-306P",
        type: "Practical",
        duration: 3
    },
    {
        code: "BP-307",
        name: "BP-307",
        type: "Practical",
        duration: 3
    },
    {
        code: "BP-308P",
        name: "BP-308P",
        type: "Practical",
        duration: 3
    }
];

// =====================================
// TIMETABLE
// =====================================

const TIMETABLE = {

    Monday: [
        {
            time: "10:00–1:00",
            subjectA: "BP-305",
            subjectB: "BP-306P",
            teacherA: "PG",
            teacherB: "NV",
            type: "Practical"
        },
        {
            time: "1:30–2:30",
            subject: "BP-304T",
            teacher: "JT",
            type: "Theory"
        },
        {
            time: "2:30–3:30",
            subject: "BP-304T",
            teacher: "JT",
            type: "Theory"
        },
        {
            time: "3:30–4:30",
            subject: "BP-303T",
            teacher: "RP",
            type: "Theory"
        }
    ],

    Tuesday: [
        {
            time: "10:00–11:00",
            subject: "BP-303T",
            teacher: "RP",
            type: "Theory"
        },
        {
            time: "11:00–12:00",
            subject: "BP-302T",
            teacher: "NV",
            type: "Theory"
        },
        {
            time: "12:00–1:00",
            subject: "BP-304",
            teacher: "JT",
            type: "Theory"
        },
        {
            time: "1:30–2:30",
            subject: "BP-304",
            teacher: "JT",
            type: "Theory"
        },
        {
            time: "2:30–3:30",
            subject: "BP-303T",
            teacher: "RP",
            type: "Theory"
        },
        {
            time: "3:30–4:30",
            subject: "BP-301T",
            teacher: "PG",
            type: "Theory"
        }
    ],

    Wednesday: [
        {
            time: "10:00–1:00",
            subjectA: "BP-308P",
            subjectB: "BP-307",
            teacherA: "JT",
            teacherB: "RP",
            type: "Practical"
        },
        {
            time: "2:30–3:30",
            subject: "BP-301T",
            teacher: "PG",
            type: "Theory"
        }
    ],

    Thursday: [
        {
            time: "10:00–1:00",
            subjectA: "BP-307",
            subjectB: "BP-308P",
            teacherA: "RP",
            teacherB: "JT",
            type: "Practical"
        },
        {
            time: "2:30–3:30",
            subject: "BP-301T",
            teacher: "PG",
            type: "Theory"
        },
        {
            time: "3:30–4:30",
            subject: "BP-302T",
            teacher: "NV",
            type: "Theory"
        }
    ],

    Friday: [
        {
            time: "10:00–11:00",
            subject: "BP-301T",
            teacher: "PG",
            type: "Theory"
        },
        {
            time: "11:00–12:00",
            subject: "BP-303T",
            teacher: "RP",
            type: "Theory"
        },
        {
            time: "12:00–1:00",
            subject: "BP-302T",
            teacher: "NV",
            type: "Theory"
        },
        {
            time: "1:30–4:30",
            subjectA: "BP-306P",
            subjectB: "BP-305",
            teacherA: "NV",
            teacherB: "PG",
            type: "Practical"
        }
    ]

};

// =====================================
// ATTENDANCE STATUS
// =====================================

const ATTENDANCE_STATUS = {
    PRESENT: "present",
    ABSENT: "absent",
    COLLEGE_ABSENT: "college-absent",
    CANCELLED: "cancelled"
};

// =====================================
// AUTOMATIC SUBJECT DURATION
// =====================================

function getSubjectDetails(subjectCode) {

    return SUBJECTS.find(
        subject => subject.code === subjectCode
    ) || null;

}

function getSubjectDuration(subjectCode) {

    const subject = getSubjectDetails(subjectCode);

    return subject ? subject.duration : 1;

}

// =====================================
// OPEN DATABASE
// =====================================

function openDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(
            DB_NAME,
            DB_VERSION
        );

        request.onupgradeneeded = event => {

            const db = event.target.result;

            if (!db.objectStoreNames.contains("profile")) {

                db.createObjectStore("profile", {
                    keyPath: "id"
                });

            }

            if (!db.objectStoreNames.contains("attendance")) {

                const store = db.createObjectStore("attendance", {
                    keyPath: "id"
                });

                store.createIndex("date", "date", {
                    unique: false
                });

                store.createIndex("subject", "subject", {
                    unique: false
                });

                store.createIndex("status", "status", {
                    unique: false
                });

            } else {

                const store = event.target.transaction
                    .objectStore("attendance");

                if (!store.indexNames.contains("date")) {
                    store.createIndex("date", "date", {
                        unique: false
                    });
                }

                if (!store.indexNames.contains("subject")) {
                    store.createIndex("subject", "subject", {
                        unique: false
                    });
                }

                if (!store.indexNames.contains("status")) {
                    store.createIndex("status", "status", {
                        unique: false
                    });
                }

            }

            if (!db.objectStoreNames.contains("settings")) {

                db.createObjectStore("settings", {
                    keyPath: "id"
                });

            }

        };

        request.onsuccess = () => {

            database = request.result;

            database.onversionchange = () => {
                database.close();
                database = null;
            };

            resolve(database);

        };

        request.onerror = () => {
            reject(request.error);
        };

    });

}

// =====================================
// SAVE DATA
// =====================================

async function saveData(storeName, data) {

    const db = database || await openDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            storeName,
            "readwrite"
        );

        transaction.objectStore(storeName).put(data);

        transaction.oncomplete = () => resolve(true);

        transaction.onerror = () => reject(transaction.error);

        transaction.onabort = () => reject(transaction.error);

    });

}

// =====================================
// GET ALL DATA
// =====================================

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

// =====================================
// GET SINGLE DATA
// =====================================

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

// =====================================
// DELETE DATA
// =====================================

async function deleteData(storeName, id) {

    const db = database || await openDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            storeName,
            "readwrite"
        );

        transaction.objectStore(storeName).delete(id);

        transaction.oncomplete = () => resolve(true);

        transaction.onerror = () => reject(transaction.error);

    });

}

// =====================================
// CLEAR STORE
// =====================================

async function clearStore(storeName) {

    const db = database || await openDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            storeName,
            "readwrite"
        );

        transaction.objectStore(storeName).clear();

        transaction.oncomplete = () => resolve(true);

        transaction.onerror = () => reject(transaction.error);

    });

}

// =====================================
// GET DATE ATTENDANCE
// =====================================

async function getDateRecords(date) {

    const db = database || await openDatabase();

    return new Promise((resolve, reject) => {

        const request = db
            .transaction("attendance", "readonly")
            .objectStore("attendance")
            .index("date")
            .getAll(date);

        request.onsuccess = () => resolve(request.result);

        request.onerror = () => reject(request.error);

    });

}

// =====================================
// CALCULATE ATTENDANCE
// =====================================

function calculateAttendance(records) {

    const validRecords = records.filter(record => {

        return (
            record.status === ATTENDANCE_STATUS.PRESENT ||
            record.status === ATTENDANCE_STATUS.ABSENT ||
            record.status === ATTENDANCE_STATUS.COLLEGE_ABSENT
        );

    });

    const totalHours = validRecords.reduce(
        (sum, record) => sum + (
            Number(record.duration) ||
            getSubjectDuration(record.subject)
        ),
        0
    );

    const attendedHours = validRecords.reduce(
        (sum, record) => {

            if (record.status === ATTENDANCE_STATUS.PRESENT) {

                return sum + (
                    Number(record.duration) ||
                    getSubjectDuration(record.subject)
                );

            }

            return sum;

        },
        0
    );

    return {

        totalHours,

        attendedHours,

        missedHours: totalHours - attendedHours,

        percentage: totalHours
            ? (attendedHours / totalHours) * 100
            : 0

    };

}

// =====================================
// MARK ENTIRE DAY COLLEGE ABSENT
// =====================================

async function markEntireDayAbsent(date, timetableRecords, remark = "College not attended") {

    const records = timetableRecords.map((item, index) => {

        const subject = item.subject || item.subjectA;

        const duration = item.type === "Practical"
            ? 3
            : 1;

        return {

            id: date + "_" + index,

            date,

            slot: index,

            time: item.time,

            subject,

            type: item.type,

            duration,

            teacher: item.teacher || item.teacherA,

            status: ATTENDANCE_STATUS.COLLEGE_ABSENT,

            remarks: remark

        };

    });

    for (const record of records) {

        await saveData("attendance", record);

    }

    return records;

}

// =====================================
// EXPORT DATABASE FUNCTIONS
// =====================================

window.AttendanceDB = {

    openDatabase,

    saveData,

    getAllData,

    getData,

    deleteData,

    clearStore,

    getDateRecords,

    getSubjectDetails,

    getSubjectDuration,

    calculateAttendance,

    markEntireDayAbsent,

    SUBJECTS,

    TIMETABLE,

    ATTENDANCE_STATUS

};
