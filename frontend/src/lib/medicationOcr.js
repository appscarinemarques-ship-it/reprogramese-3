export async function readMedicationText(file) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('por+eng');
  try {
    const result = await worker.recognize(file);
    return { text: result.data.text, confidence: result.data.confidence };
  } finally {
    await worker.terminate();
  }
}
