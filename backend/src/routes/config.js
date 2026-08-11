import { Router } from 'express';
import { CHECKLISTS, CHALLENGE_TAGS, SUPPORT_TAGS, OUTCOME_TAGS, ORDER_ISSUE_OPTIONS, FOLLOW_UP_TOPICS, PRODUCT_OPTIONS, PRODUCT_PRICES } from '../config.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({
    checklists: CHECKLISTS,
    challengeTags: CHALLENGE_TAGS,
    supportTags: SUPPORT_TAGS,
    outcomeTags: OUTCOME_TAGS,
    orderIssueOptions: ORDER_ISSUE_OPTIONS,
    followUpTopics: FOLLOW_UP_TOPICS,
    productOptions: PRODUCT_OPTIONS,
    productPrices: PRODUCT_PRICES,
  });
});

export default router;
