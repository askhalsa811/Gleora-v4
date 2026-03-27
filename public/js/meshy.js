// Meshy API calls

export async function generateMeshyModel(imageBase64, prompt) {
  const response = await fetch('/api/meshy/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64,
      prompt
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error);

  return data.taskId;
}

export async function pollMeshyStatus(taskId) {
  const response = await fetch(`/api/meshy/status/${taskId}`);
  const data = await response.json();

  if (!response.ok) throw new Error(data.error);

  return data;
}

export async function triggerMeshyRigging(modelUrl) {
  const response = await fetch('/api/meshy/rigging', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model_url: modelUrl,
      height_meters: 1.8
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error);

  return data.riggingTaskId;
}
