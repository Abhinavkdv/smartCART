// Combined Search Service
// Uses Groq for AI-powered product recommendations
// Fetches real product images and links from multiple sources

import { Platform } from 'react-native';
import { Product, ProductCategory } from '../types';
import { searchProductsWithGroq } from './groqService';
import { searchRealProducts, RealProduct, searchDirectProductLinks, searchProductImage, searchProductReviews, GoogleReview, searchStorePrice, searchRealPrices } from './serpApiService';
import { config, isSerpApiConfigured } from '../config';

// Check if we're on web (CORS blocks SerpAPI on web)
const isWeb = Platform.OS === 'web';

// Store domain mappings for Google Shopping fallback
const STORE_DOMAINS: Record<string, string> = {
  'Amazon': 'amazon.in',
  'Flipkart': 'flipkart.com',
  'Croma': 'croma.com',
  'Reliance Digital': 'reliancedigital.in',
  'Vijay Sales': 'vijaysales.com',
  'Nykaa': 'nykaa.com',
  'Myntra': 'myntra.com',
  'Tata Cliq': 'tatacliq.com',
  'Jiomart': 'jiomart.com',
};

// Generate a Google Shopping URL that shows products from a specific store
// This is BETTER than store search pages because it shows actual product listings
const getStoreSearchUrl = (storeName: string, productName: string): string => {
  const encodedQuery = encodeURIComponent(productName);
  const domain = STORE_DOMAINS[storeName];

  if (domain) {
    // Use Google Shopping with site filter - shows products directly, not search pages
    return `https://www.google.com/search?q=${encodedQuery}+site:${domain}&tbm=shop`;
  }

  // Generic Google Shopping fallback
  return `https://www.google.com/search?q=${encodedQuery}+buy+india&tbm=shop`;
};

// Static category images (guaranteed to work, no 404 errors)
const staticCategoryImages: Record<string, string[]> = {
  'Mobile': [
    'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1605236453806-6ff36851218e?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=400&fit=crop',
  ],
  'Laptop': [
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=400&h=400&fit=crop',
  ],
  'Audio': [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=400&h=400&fit=crop',
  ],
  'Tablet': [
    'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1585790050230-5dd28404ccb9?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1561154464-82e9adf32764?w=400&h=400&fit=crop',
  ],
  'Appliances': [
    'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=400&h=400&fit=crop',
  ],
  'Beauty': [
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=400&h=400&fit=crop',
  ],
  'Fashion': [
    'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
  ],
  'Home': [
    'https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&h=400&fit=crop',
  ],
};

// Product-specific images for common items - multiple images per category for variety
const productSpecificImages: Record<string, string[]> = {
  'tv': [
    'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1461151304267-38535e780c79?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1567690187548-f07b1d7bf5a9?w=400&h=400&fit=crop',
  ],
  'television': [
    'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1461151304267-38535e780c79?w=400&h=400&fit=crop',
  ],
  'fridge': [
    'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=400&h=400&fit=crop',
  ],
  'refrigerator': [
    'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=400&h=400&fit=crop',
  ],
  'washing machine': [
    'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1610557892470-55d9e80c0e68?w=400&h=400&fit=crop',
  ],
  'washer': [
    'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=400&h=400&fit=crop',
  ],
  'ac': [
    'https://images.unsplash.com/photo-1631567091196-acbc6252f7d5?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=400&h=400&fit=crop',
  ],
  'air conditioner': [
    'https://images.unsplash.com/photo-1631567091196-acbc6252f7d5?w=400&h=400&fit=crop',
  ],
  'fan': [
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400&h=400&fit=crop',
  ],
  'microwave': [
    'https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=400&h=400&fit=crop',
  ],
  'oven': [
    'https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=400&h=400&fit=crop',
  ],
  'water purifier': [
    'https://images.unsplash.com/photo-1564419320461-6870880221ad?w=400&h=400&fit=crop',
  ],
  'mixer': [
    'https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=400&h=400&fit=crop',
  ],
  'blender': [
    'https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=400&h=400&fit=crop',
  ],
  'vacuum': [
    'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=400&h=400&fit=crop',
  ],
  'headphone': [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400&h=400&fit=crop',
  ],
  'earbuds': [
    'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=400&h=400&fit=crop',
  ],
  'speaker': [
    'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=400&h=400&fit=crop',
  ],
  'watch': [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=400&h=400&fit=crop',
  ],
  'smartwatch': [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=400&h=400&fit=crop',
  ],
  'phone': [
    'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=400&fit=crop',
  ],
  'mobile': [
    'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop',
  ],
  'laptop': [
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=400&h=400&fit=crop',
  ],
  'tablet': [
    'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1585790050230-5dd28404ccb9?w=400&h=400&fit=crop',
  ],
};

// Get image for a product based on category - uses static images that always work
const getCategoryImage = (category: string, productName: string, index: number = 0): string => {
  // First, check if we have a product-specific image
  const productNameLower = productName.toLowerCase();

  // Check each key in productSpecificImages for a match
  for (const [keyword, imageUrls] of Object.entries(productSpecificImages)) {
    if (productNameLower.includes(keyword)) {
      // Use index to pick different images for different products
      return imageUrls[index % imageUrls.length];
    }
  }

  // Fallback to category-based static images
  const images = staticCategoryImages[category] || staticCategoryImages['Appliances'];
  return images[index % images.length];
};

// Get product image from reliable free sources (sync version)
const getProductImageUrl = (
  productName: string,
  category: string,
  serpProducts: RealProduct[],
  productIndex: number = 0
): string => {
  // Try to find matching product from SerpAPI results
  if (serpProducts.length > 0) {
    const nameWords = productName.toLowerCase().split(' ');
    const matchingProduct = serpProducts.find((p) => {
      const titleWords = p.title.toLowerCase();
      const matchCount = nameWords.filter((word) => titleWords.includes(word)).length;
      return matchCount >= 2 && p.thumbnail;
    });

    if (matchingProduct?.thumbnail) {
      return matchingProduct.thumbnail;
    }
  }

  // Fallback: Use category-based image (different image per product)
  return getCategoryImage(category, productName, productIndex);
};

// Main combined search function
export const searchProductsCombined = async (
  query: string,
  groqApiKey: string
): Promise<Product[]> => {
  console.log('Starting combined search for:', query);

  try {
    // Step 1: Get AI-powered product recommendations from Groq
    console.log('Fetching Groq recommendations...');
    const groqProducts = await searchProductsWithGroq(query, groqApiKey);
    console.log('Groq returned', groqProducts.length, 'products');

    // Step 2: If SerpAPI is configured AND not on web (CORS blocks SerpAPI on web)
    let serpProducts: RealProduct[] = [];
    if (isSerpApiConfigured() && !isWeb) {
      console.log('Fetching SerpAPI data (mobile only)...');
      try {
        serpProducts = await searchRealProducts(query, config.serpApiKey);
        console.log('SerpAPI returned', serpProducts.length, 'products');
      } catch (error) {
        console.log('SerpAPI failed, continuing with Groq data only');
      }
    } else if (isWeb) {
      console.log('Web platform detected - SerpAPI skipped (CORS). Using optimized search URLs.');
    } else {
      console.log('SerpAPI not configured, using fallback images');
    }

    // Step 3: Enhance Groq products with real images, prices, and DIRECT product links
    const enhancedProducts = await Promise.all(
      groqProducts.map(async (product, productIndex) => {
        // Get store names from product
        const storeNames = product.stores.map(s => s.name);

        // Try to find matching product from SerpAPI for real price and image
        let matchedSerpProduct: RealProduct | undefined;
        if (serpProducts.length > 0) {
          const nameWords = product.name.toLowerCase().split(' ').filter(w => w.length > 2);
          matchedSerpProduct = serpProducts.find((sp) => {
            const titleLower = sp.title.toLowerCase();
            const matchCount = nameWords.filter((word) => titleLower.includes(word)).length;
            return matchCount >= 2;
          });
          if (matchedSerpProduct) {
            console.log(`✓ Matched SerpAPI product: ${matchedSerpProduct.title.substring(0, 40)}...`);
          }
        }

        // Priority for images:
        // 1. Matched SerpAPI product thumbnail (real product image)
        // 2. SerpAPI Google Images search (mobile only)
        // 3. Category fallback from Unsplash

        let imageUrl = matchedSerpProduct?.thumbnail || product.image;
        const isValidImage = imageUrl &&
          imageUrl.startsWith('http') &&
          !imageUrl.includes('placehold');

        console.log(`Product: ${product.name}`);
        console.log(`  Image: ${imageUrl?.substring(0, 60)}...`);

        // If no valid image, try other sources
        if (!isValidImage) {
          // Try SerpAPI Google Images (mobile only)
          if (isSerpApiConfigured() && !isWeb) {
            try {
              console.log(`🖼️ Searching real image for: ${product.name}`);
              const realImageUrl = await searchProductImage(product.name, config.serpApiKey);
              if (realImageUrl) {
                imageUrl = realImageUrl;
                console.log(`✓ Found real image via SerpAPI`);
              }
            } catch (error) {
              console.log('Image search failed');
            }
          }

          // If still no valid image, use category fallback
          if (!imageUrl || imageUrl.includes('placehold')) {
            imageUrl = getProductImageUrl(product.name, product.category, serpProducts, productIndex);
            console.log(`Using fallback image for ${product.name}`);
          }
        }

        // Search for direct product links on each store (uses Google site: search)
        // Only on mobile - CORS blocks this on web
        let directLinks = new Map<string, string>();
        let realPrices = new Map<string, number>();

        if (isSerpApiConfigured() && !isWeb) {
          try {
            // Fetch direct links and real prices in parallel
            console.log(`🔗 Searching direct links for: ${product.name}`);
            console.log(`  Stores to search: ${storeNames.join(', ')}`);

            const [linksResult, pricesResult] = await Promise.all([
              searchDirectProductLinks(product.name, storeNames, config.serpApiKey),
              searchRealPrices(product.name, config.serpApiKey),
            ]);

            directLinks = linksResult;
            realPrices = pricesResult;

            console.log(`✅ Found ${directLinks.size}/${storeNames.length} direct links`);
            console.log(`💰 Found real prices for ${realPrices.size} stores`);
            directLinks.forEach((url, store) => {
              console.log(`  ${store}: ${url.substring(0, 60)}...`);
            });
          } catch (error) {
            console.log('❌ Direct link/price search failed, using fallback:', error);
          }
        } else if (isWeb) {
          console.log(`⚠️ Web mode - SerpAPI disabled (CORS). URLs will be search pages.`);
        } else {
          console.log(`⚠️ SerpAPI not configured - using search page URLs`);
        }

        // Update stores with direct links and REAL prices from Google Shopping
        // PRIORITY: 1. Real prices from searchRealPrices, 2. SerpAPI results, 3. AI estimate
        const updatedStores = product.stores.map((store) => {
          const directUrl = directLinks.get(store.name);
          const storeLower = store.name.toLowerCase();

          // PRIORITY 1: Use real price from Google Shopping (most accurate)
          let finalPrice = store.price;
          let priceSource = 'ai-estimated';

          // Check realPrices map first (from searchRealPrices)
          const googleShoppingPrice = realPrices.get(store.name);
          if (googleShoppingPrice && googleShoppingPrice > 0) {
            finalPrice = googleShoppingPrice;
            priceSource = 'google-shopping';
            console.log(`💰 REAL price for ${store.name}: ₹${finalPrice} (Google Shopping)`);
          }

          // PRIORITY 2: Try serpProducts if no Google Shopping price
          if (priceSource === 'ai-estimated' && serpProducts.length > 0) {
            const storeProduct = serpProducts.find((sp) => {
              const sourceLower = sp.source.toLowerCase();
              return sourceLower.includes(storeLower.split(' ')[0]) ||
                     storeLower.includes(sourceLower.split('.')[0]);
            });

            if (storeProduct && storeProduct.price > 0) {
              finalPrice = storeProduct.price;
              priceSource = 'serp-results';
              console.log(`✓ Price for ${store.name}: ₹${finalPrice} (SerpAPI)`);
            }
          }

          // PRIORITY 3: Check matched product
          if (priceSource === 'ai-estimated' && matchedSerpProduct && matchedSerpProduct.price > 0) {
            const sourceLower = matchedSerpProduct.source.toLowerCase();
            if (sourceLower.includes(storeLower.split(' ')[0]) || storeLower.includes(sourceLower.split(' ')[0])) {
              finalPrice = matchedSerpProduct.price;
              priceSource = 'matched-product';
              console.log(`✓ Price for ${store.name}: ₹${finalPrice} (matched)`);
            }
          }

          if (priceSource === 'ai-estimated') {
            console.log(`⚠️ Using AI estimate for ${store.name}: ₹${finalPrice}`);
          }

          // Return store with direct URL if available, otherwise Google Shopping fallback
          if (directUrl) {
            return {
              ...store,
              price: finalPrice,
              url: directUrl,
            };
          }

          // Fallback: Google Shopping URL (shows products from that store)
          return {
            ...store,
            price: finalPrice,
            url: getStoreSearchUrl(store.name, product.name),
          };
        });

        // Fetch real reviews from Google (mobile only - fetch for ALL products)
        let updatedReviews = product.reviews;
        let updatedRating = product.rating;
        let reviewSource = 'ai'; // Track review source

        if (isSerpApiConfigured() && !isWeb) {
          try {
            console.log(`📝 Fetching real reviews for: ${product.name}`);
            const googleReview = await searchProductReviews(product.name, config.serpApiKey);

            if (googleReview) {
              console.log(`✓ Found Google reviews: ${googleReview.rating} stars, ${googleReview.reviewCount} reviews`);
              reviewSource = 'google';

              // Use Google's rating if available
              if (googleReview.rating > 0) {
                updatedRating = googleReview.rating;
              }

              // Merge reviews - prefer Google data when available
              updatedReviews = {
                summary: googleReview.summary || product.reviews?.summary || 'No reviews available',
                pros: googleReview.pros.length > 0 ? googleReview.pros : (product.reviews?.pros || []),
                cons: googleReview.cons.length > 0 ? googleReview.cons : (product.reviews?.cons || []),
                source: 'google',
                reviewCount: googleReview.reviewCount,
              };

              // Add review count to summary if available
              if (googleReview.reviewCount > 0) {
                updatedReviews.summary = `Based on ${googleReview.reviewCount}+ Google reviews. ${updatedReviews.summary}`;
              }
            }
          } catch (error) {
            console.log('Review fetch failed, using AI reviews');
            reviewSource = 'ai';
          }
        }

        return {
          ...product,
          image: imageUrl,
          stores: updatedStores,
          rating: updatedRating,
          reviews: updatedReviews,
        };
      })
    );

    return enhancedProducts;
  } catch (error) {
    console.error('Combined search error:', error);
    throw error;
  }
};

// If SerpAPI is configured, fetch products directly from it
export const searchProductsWithSerpApi = async (query: string): Promise<Product[]> => {
  if (!isSerpApiConfigured()) {
    throw new Error('SerpAPI key not configured');
  }

  const serpProducts = await searchRealProducts(query, config.serpApiKey);

  // Convert SerpAPI results to our Product format
  return serpProducts.map((sp, index) => ({
    id: String(index + 1),
    name: sp.title,
    category: detectCategory(sp.title),
    image: sp.thumbnail || '',
    description: `From ${sp.source}`,
    bestPrice: sp.price,
    rating: sp.rating || 4.0,
    stores: [
      {
        name: sp.source,
        price: sp.price,
        url: sp.link,
      },
    ],
    reviews: {
      summary: 'Product from Google Shopping',
      pros: ['Real product listing', 'Verified price'],
      cons: ['Limited store comparison'],
    },
  }));
};

// Detect product category from title
const detectCategory = (title: string): ProductCategory => {
  const titleLower = title.toLowerCase();

  if (titleLower.includes('phone') || titleLower.includes('mobile') || titleLower.includes('iphone') || titleLower.includes('samsung galaxy')) {
    return 'Mobile';
  }
  if (titleLower.includes('laptop') || titleLower.includes('notebook') || titleLower.includes('macbook')) {
    return 'Laptop';
  }
  if (titleLower.includes('headphone') || titleLower.includes('earphone') || titleLower.includes('earbuds') || titleLower.includes('speaker')) {
    return 'Audio';
  }
  if (titleLower.includes('tablet') || titleLower.includes('ipad')) {
    return 'Tablet';
  }
  if (titleLower.includes('ac') || titleLower.includes('air conditioner') || titleLower.includes('refrigerator') || titleLower.includes('washing machine')) {
    return 'Appliances';
  }
  if (titleLower.includes('lipstick') || titleLower.includes('makeup') || titleLower.includes('skincare') || titleLower.includes('perfume')) {
    return 'Beauty';
  }
  if (titleLower.includes('shirt') || titleLower.includes('dress') || titleLower.includes('jeans') || titleLower.includes('shoes')) {
    return 'Fashion';
  }

  return 'Home';
};

export default searchProductsCombined;
