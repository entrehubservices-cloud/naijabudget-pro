export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      projectTitle = 'Inspected Project Site',
      locationText = '',
      lat,
      lng,
      approvedBudget = 0,
      buildingCount = 0,
      latestPass = null,
      passes = []
    } = body;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude and longitude are required.' });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || '';
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    const compactPasses = (Array.isArray(passes) ? passes : []).slice(0, 6).map((p) => ({
      date: p.dateLabel || p.date,
      daysAgo: p.daysAgo,
      cloudCoverPct: p.cloudCover ?? p.cloud_cover ?? null,
      ndviMean: p.ndviMean ?? null,
      bsiMean: p.bsiMean ?? null,
      vegPct: p.vegPct ?? null,
      bareBuiltPct: p.bareBuiltPct ?? null
    }));

    const buildFallbackReport = () => {
      const hasPass = Boolean(latestPass?.dateLabel);
      const age = latestPass?.daysAgo;
      const cloud = latestPass?.cloudCover;
      const bare = latestPass?.bareBuiltPct;
      const veg = latestPass?.vegPct;

      const freshnessText = hasPass
        ? `The latest ESA Sentinel-2 pass over ${locationText || `${lat}, ${lng}`} was captured on ${latestPass.dateLabel} (${age === 0 ? 'today' : `${age} day(s) ago`}) with ${cloud ?? 'N/A'}% cloud cover.`
        : `No recent cloud-free Sentinel-2 pass was returned within the last 14 days for ${locationText || `${lat}, ${lng}`}.`;

      const landText =
        typeof bare === 'number' && typeof veg === 'number'
          ? `Tile-level land classification indicates ${bare.toFixed(1)}% bare/built-up surface and ${veg.toFixed(1)}% vegetated cover.`
          : `At 10m resolution, Sentinel-2 detects land clearing, graded road corridors, and large site footprints, while sub-meter building finishes require field photos.`;

      const riskText =
        buildingCount === 0
          ? `Zero OpenStreetMap 3D building footprints are currently mapped within 550m. Treat the site as unverified until confirmed via a ward representative field link.`
          : `${buildingCount} mapped building footprint(s) exist within 550m; cross-check the exact structure against the approved budget scope (${approvedBudget ? `₦${Number(approvedBudget).toLocaleString('en-NG')}` : 'amount not entered'}).`;

      return {
        provider: 'Sentinel-2 Analytical Fallback (add GEMINI_API_KEY in Vercel for full Gemini AI reasoning)',
        generatedAt: new Date().toISOString(),
        report: [
          `1. Site Assessment: ${projectTitle} (${Number(lat).toFixed(5)}°N, ${Number(lng).toFixed(5)}°E). ${freshnessText}`,
          `2. Surface & Activity Signal: ${landText}`,
          `3. Precision & Verification Status: ${riskText}`,
          `4. Recommended Action: Generate a custom field-tracking link from the Admin Dashboard and send it to a local ward representative to attach timestamped site photos and GPS confirmation.`
        ].join('\n\n')
      };
    };

    if (!apiKey) {
      return res.status(200).json(buildFallbackReport());
    }

    const prompt = [
      'You are the Eagle Eye AI Agent inside NaijaBudget Pro, helping Nigerian civil society organizations verify public projects remotely using ESA Sentinel-2 5-day satellite metadata.',
      'Write a concise, factual, plain-English monitoring report (max 220 words) with clear numbered sections: 1) Latest Satellite Evidence, 2) What Likely Took Place on the Ground, 3) Confidence & Limitations (explicitly note 10m Sentinel-2 resolution and dry-season Harmattan drying if relevant), and 4) Next Action for CSO Field Monitors.',
      'Never invent construction completion or fake measurements not present in the JSON below.',
      '',
      'Project & Satellite Telemetry:',
      JSON.stringify({
        projectTitle,
        locationText,
        coordinates: { lat, lng },
        approvedBudgetNaira: approvedBudget,
        mapped3DBuildingsWithin550m: buildingCount,
        latestSentinel2Pass: latestPass,
        recentSentinel2Passes: compactPasses
      })
    ].join('\n');

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const gemRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.25, maxOutputTokens: 500 }
      })
    });

    if (!gemRes.ok) {
      return res.status(200).json(buildFallbackReport());
    }

    const gemData = await gemRes.json();
    const text =
      gemData?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || '';

    if (!text) {
      return res.status(200).json(buildFallbackReport());
    }

    return res.status(200).json({
      provider: `Gemini AI (${model})`,
      generatedAt: new Date().toISOString(),
      report: text
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'AI agent failed to generate report.' });
  }
}
