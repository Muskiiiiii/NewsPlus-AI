import {
  cleanArticleText,
  splitIntoSentences,
  tokenizeWords,
} from '../utils/articleUtils.js';
import { generateExtractiveSummary } from './summarizerService.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Grounded simulated chatbot that answers questions strictly from the article's
 * available title, description, content, and metadata.
 */
export function generateGroundedChatResponse(article = {}, question = '') {
  const cleanQuestion = cleanArticleText(question);
  if (!cleanQuestion) {
    return {
      answer: 'Please enter a question about this article.',
      grounded: true,
      insufficientInformation: false,
    };
  }

  const qLower = cleanQuestion.toLowerCase();
  const title = cleanArticleText(article.title || '');
  const description = cleanArticleText(article.description || '');
  const content = cleanArticleText(article.content || '');
  const source = cleanArticleText(article.source || 'the publisher');
  const author = cleanArticleText(article.author || 'the author');
  const category = cleanArticleText(article.category || 'general');

  const sentences = splitIntoSentences([description, content].filter(Boolean).join(' '));

  // Metadata questions
  if (/\b(who wrote|author|writer|published by|source|outlet)\b/.test(qLower)) {
    return {
      answer: `This article was published by ${source} (attributed to ${author}) in the ${category} section.`,
      grounded: true,
      insufficientInformation: false,
    };
  }

  // Suggested chip 1: "What is this article about?"
  if (qLower.includes('what is this article about') || /\b(about|overview|topic)\b/.test(qLower)) {
    const lead = sentences[0] || description || title;
    const second = sentences[1] ? ` ${sentences[1]}` : '';
    if (!lead) {
      return {
        answer: 'The article does not contain enough information to summarize its topic.',
        grounded: true,
        insufficientInformation: true,
      };
    }
    return {
      answer: `${lead}${second}`,
      grounded: true,
      insufficientInformation: false,
    };
  }

  // Suggested chip 2: "Why is this important?"
  if (qLower.includes('why is this important') || /\b(important|impact|matter|significance|why)\b/.test(qLower)) {
    const impactSentences = sentences.filter((s) =>
      /\b(reduce|improve|growth|cost|risk|security|efficiency|adopt|shift|cut|boost|demand|record|protect|help|enable|warning|caution|target)\b/i.test(s)
    );
    if (impactSentences.length > 0) {
      return {
        answer: `Based on the article, the key significance lies here: ${impactSentences.slice(0, 2).join(' ')}`,
        grounded: true,
        insufficientInformation: false,
      };
    }
    if (sentences.length >= 2) {
      return {
        answer: `The article highlights these broader implications: ${sentences.slice(0, 2).join(' ')}`,
        grounded: true,
        insufficientInformation: false,
      };
    }
    return {
      answer: 'The article does not contain enough information to explain its broader significance beyond the headline.',
      grounded: true,
      insufficientInformation: true,
    };
  }

  // Suggested chip 3: "What are the key takeaways?"
  if (qLower.includes('key takeaways') || /\b(takeaway|key points|highlights|bullets)\b/.test(qLower)) {
    const { bullets, insufficientContent } = generateExtractiveSummary(article);
    if (insufficientContent) {
      return {
        answer: `Only limited text is available in the feed: ${bullets[0]}`,
        grounded: true,
        insufficientInformation: true,
      };
    }
    return {
      answer: `Key takeaways from this article:\n• ${bullets.join('\n• ')}`,
      grounded: true,
      insufficientInformation: false,
    };
  }

  // Suggested chip 4: "Explain this in simple terms."
  if (qLower.includes('simple terms') || /\b(explain|eli5|simplify|plain)\b/.test(qLower)) {
    const core = sentences[0] || description || title;
    const detail = sentences[1] || '';
    if (!core) {
      return {
        answer: 'The article does not contain enough information to simplify.',
        grounded: true,
        insufficientInformation: true,
      };
    }
    return {
      answer: `In simple terms, this ${category} story from ${source} explains that ${core.charAt(0).toLowerCase()}${core.slice(1)}${detail ? ` Simply put: ${detail}` : ''}`,
      grounded: true,
      insufficientInformation: false,
    };
  }

  // General keyword matching + sentence relevance scoring
  const questionTokens = tokenizeWords(cleanQuestion);
  if (!questionTokens.length || !sentences.length) {
    return {
      answer: 'The article does not contain enough information to answer that question.',
      grounded: true,
      insufficientInformation: true,
    };
  }

  const scoredSentences = sentences.map((sentence) => {
    const sTokens = tokenizeWords(sentence);
    const sLower = sentence.toLowerCase();
    let matches = 0;

    for (const qTok of questionTokens) {
      if (sTokens.includes(qTok) || sLower.includes(qTok)) {
        matches += 1;
      }
    }

    const relevance = matches / questionTokens.length;
    return { sentence, matches, relevance };
  });

  const relevant = scoredSentences
    .filter((item) => item.matches > 0)
    .sort((a, b) => b.relevance - a.relevance || b.matches - a.matches);

  if (relevant.length === 0) {
    return {
      answer: 'The article does not contain enough information to answer that question. Try asking about the main topic, key takeaways, or entities mentioned in the story.',
      grounded: true,
      insufficientInformation: true,
    };
  }

  const topSentences = relevant.slice(0, 2).map((item) => item.sentence);
  return {
    answer: topSentences.join(' '),
    grounded: true,
    insufficientInformation: false,
  };
}

export async function answerArticleQuestion({ article, question }, options = {}) {
  const { skipDelay = false } = options;
  if (!skipDelay) {
    await sleep(450);
  }
  const response = generateGroundedChatResponse(article, question);
  return {
    ...response,
    isSimulated: true,
    disclaimer: 'Simulated article Q&A grounded strictly in available article text (not a live LLM).',
  };
}
