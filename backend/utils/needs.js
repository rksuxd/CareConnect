// Shared query for needs, including how much has been pledged and physically received so far
const NEED_SELECT = `
  SELECT n.*, c.name AS category_name, c.slug AS category_slug, d.title AS drive_title, d.status AS drive_status,
    COALESCE((SELECT SUM(pi.quantity) FROM pledge_items pi JOIN pledges p ON p.id = pi.pledge_id
              WHERE pi.need_id = n.id AND p.status IN ('Pending','Approved','Received','Distributed')), 0) AS quantity_pledged,
    COALESCE((SELECT SUM(pi.quantity_received) FROM pledge_items pi JOIN pledges p ON p.id = pi.pledge_id
              WHERE pi.need_id = n.id AND p.status IN ('Received','Distributed')), 0) AS quantity_received
  FROM needs n
  LEFT JOIN categories c ON c.id = n.category_id
  LEFT JOIN donation_drives d ON d.id = n.drive_id
`;

function normalizeNeed(row) {
  const pledged = Number(row.quantity_pledged);
  return {
    ...row,
    quantity_pledged: pledged,
    quantity_received: Number(row.quantity_received),
    remaining: Math.max(0, row.quantity_needed - pledged),
  };
}

module.exports = { NEED_SELECT, normalizeNeed };
