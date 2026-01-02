# Deployment script for Google Cloud Run
$PROJECT_ID = "aivoiceteacher-fe0f6" # Update this if your project ID is different
$REGION = "us-central1"

echo "Building and deploying to Google Cloud Run..."
gcloud run deploy aivoiceteacher-backend `
    --source . `
    --region $REGION `
    --project $PROJECT_ID `
    --allow-unauthenticated `
    --set-env-vars "TWILIO_ACCOUNT_SID=REPLACE_WITH_YOUR_SID,TWILIO_AUTH_TOKEN=REPLACE_WITH_YOUR_TOKEN,GEMINI_API_KEY=REPLACE_WITH_YOUR_KEY"

echo "Deployment complete!"
