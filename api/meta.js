export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const { searchTerm, token } = req.body;
  try {
    const url = `https://graph.facebook.com/v19.0/ads_archive?search_terms=${encodeURIComponent(searchTerm)}&ad_type=ALL&ad_reached_countries=IN&fields=id,ad_creative_body,ad_creative_link_title,ad_creative_link_description,ad_snapshot_url,page_name,impressions,spend,ad_delivery_start_time&access_token=${token}&limit=12`;
    const response = await fetch(url);
    const data = await response.json();
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}