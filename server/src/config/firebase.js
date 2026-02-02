const admin = require('firebase-admin')

let initialized = false

// Read project and storage from env with sensible fallbacks
const ENV_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT
const DEFAULT_PROJECT_ID = 'tally-12b68'
const projectId = ENV_PROJECT_ID || DEFAULT_PROJECT_ID

// Allow either a full host or a bucket id in env
const ENV_STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET || process.env.STORAGE_BUCKET || ''

function normalizeBucketName(projectId, bucket) {
  if (!bucket) return `${projectId}.appspot.com`
  // Accept either appspot.com bucket id or web host and normalize to bucket id
  if (/\.appspot\.com$/i.test(bucket)) return bucket
  // If user passed something like project-id.firebasestorage.app, normalize to appspot bucket
  return `${projectId}.appspot.com`
}

function ensureFirebaseInitialized() {
  if (initialized && admin.apps.length) return

  if (admin.apps.length) {
    initialized = true
    return
  }

  const storageBucket = normalizeBucketName(projectId, ENV_STORAGE_BUCKET)

  let credential
  try {
    // Try to get service account from environment variables
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      // If it's a JSON string
      try {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
        credential = admin.credential.cert(serviceAccount)
        console.log('[Firebase] Initialized with service account from FIREBASE_SERVICE_ACCOUNT')
      } catch (e) {
        console.error('[Firebase] Failed to parse FIREBASE_SERVICE_ACCOUNT:', e.message)
        throw new Error(`Failed to parse FIREBASE_SERVICE_ACCOUNT: ${e.message}`)
      }
    } else if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
      // Individual fields
      credential = admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      })
      console.log('[Firebase] Initialized with service account from individual env vars')
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      // Use the file path for ADC
      credential = admin.credential.applicationDefault()
      console.log('[Firebase] Using GOOGLE_APPLICATION_CREDENTIALS at', process.env.GOOGLE_APPLICATION_CREDENTIALS)
    } else {
      // Fallback to application default (for GCP environments)
      try {
        credential = admin.credential.applicationDefault()
        console.warn('[Firebase] Using applicationDefault() - ensure GOOGLE_APPLICATION_CREDENTIALS is set or running on GCP')
      } catch (defaultError) {
        console.error('[Firebase] applicationDefault() failed:', defaultError.message)
        throw new Error('No Firebase credentials found. Add them to server/.env')
      }
    }

    admin.initializeApp({
      credential,
      projectId,
      storageBucket,
    })

    console.log('[Firebase] Successfully initialized Firebase Admin SDK')
    console.log('[Firebase] Project ID:', projectId)
    console.log('[Firebase] Storage Bucket:', storageBucket)
    initialized = true
  } catch (error) {
    console.error('[Firebase] Failed to initialize:', error.message)
    console.error('[Firebase] Stack:', error.stack)
    throw new Error(`Firebase Admin initialization failed: ${error.message}. Check your service account credentials.`)
  }
}

function db() {
  return admin.firestore()
}

function bucket() {
  return admin.storage().bucket()
}

module.exports = { admin, ensureFirebaseInitialized, db, bucket }
