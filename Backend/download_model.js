// download_model.js
const { pipeline, env } = require("@xenova/transformers");

async function downloadModel() {
  console.log("Starting download of Xenova/DeBERTa-v3-base-mnli (quantized: true)...");
  
  try {
    const classifier = await pipeline(
      "zero-shot-classification", 
      "Xenova/DeBERTa-v3-base-mnli", 
      {
        quantized: true,
        progress_callback: (progress) => {
          if (progress.status === 'downloading') {
            const percent = (progress.progress !== undefined) ? Math.round(progress.progress) : 0;
            process.stdout.write(`\rDownloading ${progress.file}: ${percent}%`);
          } else if (progress.status === 'done') {
            console.log(`\nFinished downloading ${progress.file}`);
          } else if (progress.status === 'ready') {
            console.log(`\nModel is fully loaded and ready in cache!`);
          }
        }
      }
    );
    
    console.log("\nDownload complete! You can now start the backend.");
    process.exit(0);
  } catch (error) {
    console.error("\nError downloading model:", error);
    process.exit(1);
  }
}

downloadModel();
