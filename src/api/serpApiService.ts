// SerpAPI Service for real product search
// Get FREE API key at: https://serpapi.com/ (100 searches/month free)

export interface RealProduct {
  title: string;
  link: string;
  price: number;
  source: string;
  thumbnail: string;
  rating?: number;
}

export interface ProductSearchResult {
  products: RealProduct[];
}

export interface DirectProductLink {
  store: string;
  url: string;
  title: string;
}

const SERPAPI_URL = 'https://serpapi.com/search.json';

// Store site domains for direct link search
const STORE_SITES: Record<string, string> = {
  'Amazon': 'amazon.in',
  'Flipkart': 'flipkart.com',
  'Croma': 'croma.com',
  'Reliance Digital': 'reliancedigital.in',
  'Vijay Sales': 'vijaysales.com',
  'Tata Cliq': 'tatacliq.com',
  'JioMart': 'jiomart.com',
  'Nykaa': 'nykaa.com',
  'Myntra': 'myntra.com',
};

// Parse price string to number (moved here so it can be used by all functions)
const parsePrice = (priceStr: string | number): number => {
  if (typeof priceStr === 'number') return priceStr;
  // Remove currency symbols and commas, extract number
  const match = priceStr.replace(/[₹,]/g, '').match(/[\d.]+/);
  return match ? parseFloat(match[0]) : 0;
};

// Store-specific patterns that indicate a DIRECT PRODUCT PAGE (not search/category)
const PRODUCT_PAGE_PATTERNS: Record<string, RegExp[]> = {
  'Amazon': [/\/dp\//, /\/gp\/product\//, /\/product\//],
  'Flipkart': [/\/p\/itm/, /\/p\//, /itm[A-Za-z0-9]+/],
  'Croma': [/\/p\//, /\/product\//],
  'Reliance Digital': [/\/p\//, /\/product\//],
  'Vijay Sales': [/\/product\//, /\/p\//],
  'Tata Cliq': [/\/p\//, /\/product\//],
  'JioMart': [/\/p\//, /\/product\//],
  'Nykaa': [/\/p\//, /\/product\//],
  'Myntra': [/\/buy\//, /\/\d+\/buy/],
};

// URLs that should NEVER be considered product pages
const SEARCH_PAGE_PATTERNS = [
  /\/search/i,
  /\/s\?/,
  /\/s\/ref=/,
  /\/category\//i,
  /\/browse\//i,
  /\/b\?/,
  /\/b\/ref=/,
  /\/gp\/browse/,
  /\/stores\//,
  /\/shop\//i,
  /searchB\?/,
  /\?q=/,
  /\?query=/,
  /\?keyword=/,
];

// Check if URL is a direct product page for a specific store
const isDirectProductPage = (url: string, storeName: string): boolean => {
  // First, check if it's a search/category page (reject these)
  for (const pattern of SEARCH_PAGE_PATTERNS) {
    if (pattern.test(url)) {
      return false;
    }
  }

  // Then check if it matches product page patterns for this store
  const patterns = PRODUCT_PAGE_PATTERNS[storeName];
  if (patterns) {
    for (const pattern of patterns) {
      if (pattern.test(url)) {
        return true;
      }
    }
  }

  // For unknown stores, assume it's a product page if it doesn't match search patterns
  return true;
};

// Search for direct product link and REAL PRICE on a specific store using Google
export const searchDirectProductLink = async (
  productName: string,
  storeName: string,
  apiKey: string
): Promise<DirectProductLink | null> => {
  try {
    const site = STORE_SITES[storeName];
    if (!site) {
      console.log(`No site mapping for store: ${storeName}`);
      return null;
    }

    // Create a more specific search query - add "buy" to help find product pages
    const query = `${productName} buy site:${site}`;
    console.log(`🔍 Searching: ${query}`);

    const params = new URLSearchParams({
      api_key: apiKey,
      engine: 'google',
      q: query,
      gl: 'in',
      hl: 'en',
      num: '5', // Get top 5 results for better matching
    });

    const response = await fetch(`${SERPAPI_URL}?${params.toString()}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`SerpAPI error for ${storeName}:`, response.status, errorText);
      return null;
    }

    const data = await response.json();

    if (data.organic_results && data.organic_results.length > 0) {
      // Find the best matching result - MUST be a product page, not search
      for (const result of data.organic_results) {
        const url = result.link || '';
        const title = result.title || '';

        // Check if this is a direct product page
        if (isDirectProductPage(url, storeName)) {
          console.log(`✅ Found DIRECT product link for ${storeName}: ${url.substring(0, 80)}...`);
          return {
            store: storeName,
            url: result.link,
            title: result.title,
          };
        } else {
          console.log(`⚠️ Skipping search/category page: ${url.substring(0, 60)}...`);
        }
      }

      // If no direct product page found, DON'T return a search page
      console.log(`❌ No direct product page found for ${storeName} (all results were search/category pages)`);
      return null;
    }

    console.log(`❌ No results found for ${storeName}`);
    return null;
  } catch (error) {
    console.error(`Error searching direct link for ${storeName}:`, error);
    return null;
  }
};

// Search for REAL price of a product on a specific store
export const searchStorePrice = async (
  productName: string,
  storeName: string,
  apiKey: string
): Promise<number | null> => {
  try {
    const site = STORE_SITES[storeName];
    if (!site) return null;

    // Search Google Shopping specifically for this product on this store
    const params = new URLSearchParams({
      api_key: apiKey,
      engine: 'google_shopping',
      q: `${productName} site:${site}`,
      gl: 'in',
      hl: 'en',
      num: '5',
    });

    const response = await fetch(`${SERPAPI_URL}?${params.toString()}`);
    if (!response.ok) return null;

    const data = await response.json();

    if (data.shopping_results && data.shopping_results.length > 0) {
      // Find the best matching result from this store
      const storeResults = data.shopping_results.filter((item: any) => {
        const source = (item.source || '').toLowerCase();
        const storeLower = storeName.toLowerCase();
        return source.includes(storeLower.split(' ')[0]) ||
               storeLower.includes(source.split('.')[0]);
      });

      if (storeResults.length > 0) {
        const price = parsePrice(storeResults[0].price || storeResults[0].extracted_price || '0');
        console.log(`✓ Real price for ${productName} on ${storeName}: ₹${price}`);
        return price;
      }
    }

    return null;
  } catch (error) {
    console.error(`Error searching price for ${storeName}:`, error);
    return null;
  }
};

// Search direct links for multiple stores in parallel
export const searchDirectProductLinks = async (
  productName: string,
  storeNames: string[],
  apiKey: string
): Promise<Map<string, string>> => {
  const linkMap = new Map<string, string>();

  // Search all stores in parallel
  const promises = storeNames.map(async (store) => {
    const result = await searchDirectProductLink(productName, store, apiKey);
    if (result) {
      return { store, url: result.url };
    }
    return null;
  });

  const results = await Promise.allSettled(promises);
  results.forEach((result) => {
    if (result.status === 'fulfilled' && result.value) {
      linkMap.set(result.value.store, result.value.url);
    }
  });

  return linkMap;
};

// Fetch REAL prices for a product from Google Shopping - returns actual store prices
export const searchRealPrices = async (
  productName: string,
  apiKey: string
): Promise<Map<string, number>> => {
  const priceMap = new Map<string, number>();

  try {
    // Search Google Shopping for this product to get real prices from all stores
    const params = new URLSearchParams({
      api_key: apiKey,
      engine: 'google_shopping',
      q: productName,
      gl: 'in',
      hl: 'en',
      num: '20', // Get more results to find prices from different stores
    });

    console.log(`💰 Fetching real prices for: ${productName}`);
    const response = await fetch(`${SERPAPI_URL}?${params.toString()}`);

    if (!response.ok) {
      console.log('Price fetch failed:', response.status);
      return priceMap;
    }

    const data = await response.json();

    if (data.shopping_results && data.shopping_results.length > 0) {
      // Group results by store and get the best price for each
      const storeNameMapping: Record<string, string> = {
        'amazon': 'Amazon',
        'amazon.in': 'Amazon',
        'flipkart': 'Flipkart',
        'flipkart.com': 'Flipkart',
        'croma': 'Croma',
        'croma.com': 'Croma',
        'reliance': 'Reliance Digital',
        'reliancedigital': 'Reliance Digital',
        'vijay': 'Vijay Sales',
        'vijaysales': 'Vijay Sales',
        'tatacliq': 'Tata Cliq',
        'tata cliq': 'Tata Cliq',
        'jiomart': 'Jiomart',
        'nykaa': 'Nykaa',
        'myntra': 'Myntra',
      };

      data.shopping_results.forEach((item: any) => {
        const source = (item.source || '').toLowerCase();
        const price = parsePrice(item.extracted_price || item.price || '0');

        if (price > 0) {
          // Find matching store name
          for (const [key, storeName] of Object.entries(storeNameMapping)) {
            if (source.includes(key)) {
              // Only update if we don't have a price yet or found a lower one
              const existingPrice = priceMap.get(storeName);
              if (!existingPrice || price < existingPrice) {
                priceMap.set(storeName, price);
                console.log(`  💵 ${storeName}: ₹${price} (from ${source})`);
              }
              break;
            }
          }
        }
      });

      console.log(`✅ Found real prices for ${priceMap.size} stores`);
    }

    return priceMap;
  } catch (error) {
    console.error('Error fetching real prices:', error);
    return priceMap;
  }
};

// Generate direct store URL based on product title and source (fallback)
const generateDirectStoreUrl = (title: string, source: string): string => {
  const encodedTitle = encodeURIComponent(title);
  const sourceLower = source.toLowerCase();

  if (sourceLower.includes('amazon')) {
    return `https://www.amazon.in/s?k=${encodedTitle}&ref=nb_sb_noss_1`;
  }
  if (sourceLower.includes('flipkart')) {
    return `https://www.flipkart.com/search?q=${encodedTitle}&sort=relevance`;
  }
  if (sourceLower.includes('croma')) {
    return `https://www.croma.com/search/?q=${encodedTitle}`;
  }
  if (sourceLower.includes('reliance') || sourceLower.includes('jiomart')) {
    return `https://www.jiomart.com/search/${encodedTitle}`;
  }
  if (sourceLower.includes('vijay')) {
    return `https://www.vijaysales.com/search/${title.replace(/\s+/g, '%20')}`;
  }
  if (sourceLower.includes('tata') || sourceLower.includes('cliq')) {
    return `https://www.tatacliq.com/search/?searchCategory=all&text=${encodedTitle}`;
  }

  return `https://www.google.com/search?q=${encodedTitle}&tbm=shop`;
};

export const searchRealProducts = async (
  query: string,
  apiKey: string
): Promise<RealProduct[]> => {
  try {
    // Use Google Shopping for product search - get more results for better price matching
    const params = new URLSearchParams({
      api_key: apiKey,
      engine: 'google_shopping',
      q: query,
      gl: 'in', // India
      hl: 'en',
      num: '30', // Get more results for better store/price matching
    });

    console.log('SerpAPI request:', query);
    const response = await fetch(`${SERPAPI_URL}?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`SerpAPI request failed: ${response.status}`);
    }

    const data = await response.json();

    if (!data.shopping_results || data.shopping_results.length === 0) {
      console.log('No shopping results found');
      return [];
    }

    console.log('SerpAPI found', data.shopping_results.length, 'results');

    // Process shopping results with direct store URLs
    const products: RealProduct[] = data.shopping_results.map((item: any) => {
      const title = item.title || 'Unknown Product';
      const source = item.source || 'Unknown';

      return {
        title,
        // Generate direct store URL instead of Google redirect
        link: generateDirectStoreUrl(title, source),
        price: parsePrice(item.price || item.extracted_price || '0'),
        source,
        thumbnail: item.thumbnail || '',
        rating: item.rating || 0,
      };
    });

    return products;
  } catch (error) {
    console.error('SerpAPI Error:', error);
    throw error;
  }
};

// Fetch real product reviews from Google via SerpAPI
export interface GoogleReview {
  rating: number;
  reviewCount: number;
  summary: string;
  pros: string[];
  cons: string[];
}

export const searchProductReviews = async (
  productName: string,
  apiKey: string
): Promise<GoogleReview | null> => {
  try {
    // Search Google for actual product reviews
    const params = new URLSearchParams({
      api_key: apiKey,
      engine: 'google',
      q: `${productName} review India user experience`,
      gl: 'in',
      hl: 'en',
      num: '10',
    });

    console.log('Searching real reviews for:', productName);
    const response = await fetch(`${SERPAPI_URL}?${params.toString()}`);

    if (!response.ok) {
      console.log('Review search failed:', response.status);
      return null;
    }

    const data = await response.json();

    // Extract review data from Google search results
    const pros: string[] = [];
    const cons: string[] = [];
    let summary = '';
    let rating = 0;
    let reviewCount = 0;

    // Check for knowledge graph rating
    if (data.knowledge_graph?.rating) {
      rating = data.knowledge_graph.rating;
      reviewCount = data.knowledge_graph.reviews || 0;
    }

    // Extract snippets from organic results for real user opinions
    if (data.organic_results && data.organic_results.length > 0) {
      const snippets: string[] = [];

      data.organic_results.slice(0, 5).forEach((result: any) => {
        const snippet = result.snippet || '';
        const snippetLower = snippet.toLowerCase();

        // Collect relevant snippets
        if (snippet.length > 20) {
          snippets.push(snippet);
        }

        // Extract pros (positive keywords)
        if (snippetLower.includes('great') || snippetLower.includes('excellent') ||
            snippetLower.includes('best') || snippetLower.includes('amazing') ||
            snippetLower.includes('good value') || snippetLower.includes('recommend')) {
          const proMatch = snippet.match(/[^.]*(?:great|excellent|best|amazing|good|recommend)[^.]*/i);
          if (proMatch && proMatch[0].length < 80) {
            pros.push(proMatch[0].trim());
          }
        }

        // Extract cons (negative keywords)
        if (snippetLower.includes('issue') || snippetLower.includes('problem') ||
            snippetLower.includes('poor') || snippetLower.includes('bad') ||
            snippetLower.includes('not worth') || snippetLower.includes('disappointed')) {
          const conMatch = snippet.match(/[^.]*(?:issue|problem|poor|bad|not worth|disappointed)[^.]*/i);
          if (conMatch && conMatch[0].length < 80) {
            cons.push(conMatch[0].trim());
          }
        }
      });

      // Create summary from first relevant snippet
      if (snippets.length > 0) {
        const firstSnippet = snippets[0];
        summary = firstSnippet.length > 120 ? firstSnippet.substring(0, 117) + '...' : firstSnippet;
      }
    }

    // Fallback: check shopping results for ratings
    if (rating === 0 && data.shopping_results && data.shopping_results.length > 0) {
      const topResults = data.shopping_results.slice(0, 3);
      let totalRating = 0;
      let ratingCountLocal = 0;

      topResults.forEach((item: any) => {
        if (item.rating) {
          totalRating += item.rating;
          ratingCountLocal++;
        }
        if (item.reviews) {
          reviewCount += item.reviews;
        }
      });

      if (ratingCountLocal > 0) {
        rating = totalRating / ratingCountLocal;
      }
    }

    // Generate default summary if none found
    if (!summary) {
      if (rating >= 4.5) {
        summary = 'Highly rated by customers with excellent feedback.';
      } else if (rating >= 4.0) {
        summary = 'Well-reviewed product with positive customer experiences.';
      } else if (rating >= 3.5) {
        summary = 'Mixed reviews. Consider checking detailed feedback.';
      } else if (rating > 0) {
        summary = 'Some concerns reported. Read reviews before purchase.';
      } else {
        summary = 'Limited reviews available for this product.';
      }
    }

    // Only return if we have meaningful data
    if (rating > 0 || pros.length > 0 || cons.length > 0 || summary) {
      return {
        rating: Math.round(rating * 10) / 10,
        reviewCount,
        summary,
        pros: [...new Set(pros)].slice(0, 3), // Remove duplicates
        cons: [...new Set(cons)].slice(0, 2),
      };
    }

    return null;
  } catch (error) {
    console.error('Review search error:', error);
    return null;
  }
};

// Batch fetch reviews for multiple products
export const searchProductReviewsBatch = async (
  productNames: string[],
  apiKey: string
): Promise<Map<string, GoogleReview>> => {
  const reviewMap = new Map<string, GoogleReview>();

  // Limit to first 3 products to conserve API calls
  const limitedNames = productNames.slice(0, 3);

  const promises = limitedNames.map(async (name) => {
    const review = await searchProductReviews(name, apiKey);
    return { name, review };
  });

  const results = await Promise.allSettled(promises);
  results.forEach((result) => {
    if (result.status === 'fulfilled' && result.value.review) {
      reviewMap.set(result.value.name, result.value.review);
    }
  });

  return reviewMap;
};

// Search for product image using Google Images via SerpAPI
export const searchProductImage = async (
  productName: string,
  apiKey: string
): Promise<string> => {
  try {
    // Search Google Images for the product
    const params = new URLSearchParams({
      api_key: apiKey,
      engine: 'google_images',
      q: `${productName} product`,
      gl: 'in',
      hl: 'en',
      num: '1',
      safe: 'active',
    });

    console.log('Searching image for:', productName);
    const response = await fetch(`${SERPAPI_URL}?${params.toString()}`);

    if (!response.ok) {
      console.log('Image search failed:', response.status);
      return '';
    }

    const data = await response.json();

    if (data.images_results && data.images_results.length > 0) {
      // Get the first image result
      const imageResult = data.images_results[0];
      const imageUrl = imageResult.thumbnail || imageResult.original;
      console.log('Found image:', imageUrl?.substring(0, 60));
      return imageUrl || '';
    }

    return '';
  } catch (error) {
    console.error('Image search error:', error);
    return '';
  }
};

// Batch search images for multiple products
export const searchProductImages = async (
  productNames: string[],
  apiKey: string
): Promise<Map<string, string>> => {
  const imageMap = new Map<string, string>();

  // Search in parallel with limit
  const promises = productNames.map(async (name) => {
    const imageUrl = await searchProductImage(name, apiKey);
    return { name, imageUrl };
  });

  const results = await Promise.allSettled(promises);
  results.forEach((result) => {
    if (result.status === 'fulfilled' && result.value.imageUrl) {
      imageMap.set(result.value.name, result.value.imageUrl);
    }
  });

  return imageMap;
};

// Free alternative: Use DuckDuckGo for product images (no API key needed)
export const fetchProductImage = async (productName: string): Promise<string> => {
  try {
    // Use a proxy service or direct approach for images
    // DuckDuckGo instant answer API
    const encodedQuery = encodeURIComponent(productName);
    const response = await fetch(
      `https://api.duckduckgo.com/?q=${encodedQuery}&format=json&no_html=1&skip_disambig=1`
    );

    if (response.ok) {
      const data = await response.json();
      if (data.Image) {
        return data.Image;
      }
    }
  } catch (error) {
    console.log('DuckDuckGo image fetch failed:', error);
  }

  // Fallback to placeholder
  return '';
};

// Fetch multiple product images in batch
export const fetchProductImages = async (
  products: { name: string; category: string }[]
): Promise<Map<string, string>> => {
  const imageMap = new Map<string, string>();

  // Fetch images in parallel with a limit
  const batchSize = 5;
  for (let i = 0; i < products.length; i += batchSize) {
    const batch = products.slice(i, i + batchSize);
    const promises = batch.map(async (product) => {
      const image = await fetchProductImage(`${product.name} ${product.category}`);
      return { name: product.name, image };
    });

    const results = await Promise.allSettled(promises);
    results.forEach((result) => {
      if (result.status === 'fulfilled' && result.value.image) {
        imageMap.set(result.value.name, result.value.image);
      }
    });
  }

  return imageMap;
};

export default searchRealProducts;
