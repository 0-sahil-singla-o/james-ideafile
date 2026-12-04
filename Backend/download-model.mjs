(async () => {
  const { pipeline } = await import("@xenova/transformers");
  console.log("Downloading Xenova/bart-large-mnli...");
  await pipeline("zero-shot-classification", "Xenova/bart-large-mnli", {
    quantized: false,
  });
  console.log("Download complete!");
})();
