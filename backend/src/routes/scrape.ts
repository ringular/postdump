// POST /api/v1/scrape — preview endpoint for link dumps
// Fetches URL metadata before the user commits to generation
import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { scrapeUrl } from '../scrape';

const router = Router();

function validate(req: Request, res: Response, next: () => void) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ error: 'Validation failed', details: errors.array() });
    return;
  }
  next();
}

router.post('/', [
  body('url').isURL({ require_protocol: true }).withMessage('Valid URL required'),
  validate,
], async (req: Request, res: Response): Promise<void> => {
  try {
    const { url } = req.body;

    const result = await scrapeUrl(url);

    if (!result) {
      res.status(422).json({ error: 'Could not scrape URL', hint: 'The site may be unreachable or not HTML.' });
      return;
    }

    res.json({
      url: result.url,
      title: result.title,
      description: result.description,
      favicon: result.favicon,
      siteName: result.siteName,
      // bodyText intentionally omitted — preview only, not the full article
    });
  } catch (err: any) {
    console.error('[scrape endpoint]', err);
    res.status(500).json({ error: err.message || 'Scrape failed' });
  }
});

export default router;
