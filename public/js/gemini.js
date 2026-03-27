// Gemini API calls

export async function generateConceptArt(prompt, style) {
  const response = await fetch('/api/gemini/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, style })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error);

  return data.imageBase64;
}

export async function generateSideView(imageBase64, prompt, direction) {
  const response = await fetch('/api/gemini/sideview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      originalImageBase64: imageBase64,
      direction
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error);

  return data.imageBase64;
}

export async function inpaintZone(imageBase64, zone, instruction) {
  const response = await fetch('/api/gemini/inpaint', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64,
      zone,
      instruction
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error);

  return data.imageBase64;
}
