// --- SMARTCHEF – Recipe Finder: script.js (FINAL VERSION) ---

// --- API Configuration (Using Spoonacular for Full Details) ---
const API_KEY = "a4206f733273465ebabb58b4139a0243"; // REPLACE THIS!
const SEARCH_ENDPOINT = "https://api.spoonacular.com/recipes/complexSearch";
const DETAIL_ENDPOINT = "https://api.spoonacular.com/recipes/";

// --- DOM Elements ---
const ingredientsInput = document.getElementById('ingredients');
const cuisineSelect = document.getElementById('cuisine-type');
const timeSelect = document.getElementById('cooking-time');
const findRecipesBtn = document.getElementById('find-recipes-btn');
const recipeResultsDiv = document.getElementById('recipe-results');
const noResultsMsg = document.getElementById('no-results-msg');
const loadingSpinner = document.getElementById('loading-spinner');
const recipeModal = document.getElementById('recipe-modal');
const modalBody = document.getElementById('modal-body');
const closeModalBtn = document.querySelector('.close-btn');

// --- Event Listeners ---
findRecipesBtn.addEventListener('click', fetchAndDisplayRecipes);
closeModalBtn.addEventListener('click', () => {
    recipeModal.style.display = 'none';
});
window.addEventListener('click', (event) => {
    if (event.target == recipeModal) {
        recipeModal.style.display = 'none';
    }
});

// --- Bonus Feature: Local Storage Handlers ---

function getFavorites() {
    // Retrieves array of favorite recipe IDs from local storage
    return JSON.parse(localStorage.getItem('smartchef_favorites')) || [];
}

function saveFavoriteRecipe(recipeId) {
    const favorites = getFavorites();
    const recipeIdStr = String(recipeId);

    if (!favorites.includes(recipeIdStr)) {
        favorites.push(recipeIdStr);
        localStorage.setItem('smartchef_favorites', JSON.stringify(favorites));
        alert('Recipe saved to favorites!');
    } else {
        alert('Recipe is already in your favorites.');
    }
}

function loadFavoriteRecipes() {
    const favorites = getFavorites();
    if (favorites.length === 0) {
        alert('No recipes saved in your favorites yet!');
        return;
    }

    // Clear main results and show a loading state for the favorites
    recipeResultsDiv.innerHTML = '';
    noResultsMsg.style.display = 'none';
    loadingSpinner.style.display = 'flex';
    
    // Fetch details for each favorite recipe (sequential to avoid hitting rate limits too fast)
    Promise.all(favorites.map(id => 
        fetch(`${DETAIL_ENDPOINT}${id}/information?apiKey=${API_KEY}&includeNutrition=true`)
        .then(res => res.json())
        .catch(err => console.error(`Failed to load favorite recipe ID ${id}`, err))
    ))
    .then(detailedRecipes => {
        // Map the detailed info into the structure needed by displayRecipes
        const recipes = detailedRecipes.filter(r => r && r.id).map(r => ({
            id: r.id,
            title: r.title,
            image: r.image,
            readyInMinutes: r.readyInMinutes,
            servings: r.servings,
            cuisine: r.cuisines ? r.cuisines[0] : 'Mixed'
        }));
        
        // Temporarily change the header and display the saved recipes
        recipeResultsDiv.innerHTML = '<h2>⭐ Your Saved Favorites</h2>';
        displayRecipes(recipes);
        
    })
    .finally(() => {
        loadingSpinner.style.display = 'none';
    });
}

// Add a button to the header or main section for loading favorites (optional, but helpful)
document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.search-section');
    if (header) {
        const favoriteBtn = document.createElement('button');
        favoriteBtn.id = 'load-favorites-btn';
        favoriteBtn.className = 'elegant-btn';
        favoriteBtn.style.marginTop = '20px';
        favoriteBtn.style.backgroundColor = '#2ecc71'; // Green for distinct action
        favoriteBtn.style.display = 'block';
        favoriteBtn.innerHTML = '<i class="fas fa-heart"></i> Load Favorites';
        favoriteBtn.addEventListener('click', loadFavoriteRecipes);
        header.appendChild(favoriteBtn);
    }
});


// --- Core Function: 1. Fetch Recipes (Initial Search) ---
async function fetchAndDisplayRecipes() {
    const ingredients = ingredientsInput.value.trim();
    const cuisine = cuisineSelect.value;
    const time = timeSelect.value;
    
    if (API_KEY === "YOUR_SPOONACULAR_API_KEY") {
        noResultsMsg.style.display = 'block';
        noResultsMsg.innerHTML = "🚨 **API Key Error:** Please replace 'YOUR_SPOONACULAR_API_KEY' in script.js with your actual key.";
        return;
    }

    recipeResultsDiv.innerHTML = '';
    noResultsMsg.style.display = 'none';
    loadingSpinner.style.display = 'flex'; 

    let url = new URL(SEARCH_ENDPOINT);
    let params = {
        apiKey: API_KEY,
        query: ingredients, 
        number: 12, 
        addRecipeInformation: true, 
        instructionsRequired: true, 
        fillIngredients: true, 
    };

    if (cuisine) { params.cuisine = cuisine; }
    if (time) { params.maxReadyTime = time; }
    
    url.search = new URLSearchParams(params).toString();

    try {
        const response = await fetch(url);
        if (!response.ok) { throw new Error(`API response error: ${response.statusText}. Check your API Key or Quota.`); }

        const data = await response.json();
        const recipes = data.results.filter(r => r.analyzedInstructions && r.analyzedInstructions.length > 0); 
        
        displayRecipes(recipes);

    } catch (error) {
        console.error("API Call Failed:", error);
        noResultsMsg.style.display = 'block';
        noResultsMsg.innerHTML = `⚠️ **Error:** Failed to load recipes. Please check your **API Key** or **daily usage quota**.`;
        
    } finally {
        loadingSpinner.style.display = 'none'; 
    }
}

// --- Function: Display Recipe Cards (Unchanged) ---
function displayRecipes(recipes) {
    recipeResultsDiv.innerHTML = '';
    
    if (recipes.length === 0) {
        noResultsMsg.style.display = 'block';
        noResultsMsg.innerHTML = 'No recipes found matching your criteria. Try different ingredients or relax your filters!';
        return;
    }

    noResultsMsg.style.display = 'none';

    recipes.forEach(recipe => {
        const card = document.createElement('div');
        card.className = 'recipe-card';
        card.setAttribute('data-recipe-id', recipe.id); 

        const shortDesc = `Cuisine: ${recipe.cuisine || 'Mixed'} - Serves ${recipe.servings || 'N/A'}`;
        const totalTime = recipe.readyInMinutes > 0 ? `${recipe.readyInMinutes} mins` : 'N/A';

        card.innerHTML = `
            <img src="${recipe.image}" alt="${recipe.title}">
            <div class="card-content">
                <h3>${recipe.title}</h3>
                <p>${shortDesc}</p>
                <span class="time-badge"><i class="far fa-clock"></i> ${totalTime}</span>
            </div>
        `;
        
        card.addEventListener('click', () => fetchDetailedRecipe(recipe.id));
        recipeResultsDiv.appendChild(card);
    });
}

// --- Core Function: 2. Fetch Detailed Recipe (Second API Call for Full Data) ---
async function fetchDetailedRecipe(recipeId) {
    loadingSpinner.style.display = 'flex'; 

    let url = `${DETAIL_ENDPOINT}${recipeId}/information?apiKey=${API_KEY}&includeNutrition=true`;

    try {
        const response = await fetch(url);
        if (!response.ok) { throw new Error(`Detail API error: ${response.statusText}`); }
        const recipe = await response.json();
        
        showDetailedRecipe(recipe);

    } catch (error) {
        console.error("Detailed Fetch Failed:", error);
        alert("Failed to load recipe details. Check API quota or network connection.");
    } finally {
        loadingSpinner.style.display = 'none';
    }
}


// --- Core Function: Show Detailed Recipe Popup (Includes Save Button) ---
function showDetailedRecipe(recipe) {
    const totalTime = recipe.readyInMinutes > 0 ? `${recipe.readyInMinutes} minutes` : 'Time N/A';
    const sourceName = recipe.sourceName || 'Unknown Source';

    // 1. Ingredients
    const ingredientsHtml = recipe.extendedIngredients.map(ing => `<li>${ing.original}</li>`).join('');
    
    // 2. Procedure
    let procedureHtml = '';
    if (recipe.analyzedInstructions && recipe.analyzedInstructions.length > 0) {
        recipe.analyzedInstructions[0].steps.forEach(step => {
            procedureHtml += `<li>**Step ${step.number}:** ${step.step}</li>`;
        });
    } else {
        procedureHtml = `<li>**Procedure not available:** Please check the original source <a href="${recipe.sourceUrl}" target="_blank">${sourceName}</a></li>`;
    }

    // 3. Nutrition (The section that struggles with incomplete API data)
    let nutritionHtml = '';
    if (recipe.nutrition && recipe.nutrition.nutrients) {
        const nutrientsToShow = ['Calories', 'Protein', 'Fat', 'Carbohydrates'];
        
        recipe.nutrition.nutrients
            .filter(n => nutrientsToShow.includes(n.title))
            .forEach(nut => {
                nutritionHtml += `
                    <tr>
                        <td>${nut.title}</td>
                        <td>${Math.round(nut.amount)} ${nut.unit}</td>
                    </tr>
                `;
            });
            
        // Displays the message if the data is available but the key elements are missing
        if (nutritionHtml === '') {
             nutritionHtml = '<tr><td colspan="2">Key nutrition data unavailable. (Try searching for a simpler recipe.)</td></tr>';
        }
            
    } else {
        // Displays the message if the entire nutrition object is missing
        nutritionHtml = '<tr><td colspan="2">Nutrition data unavailable for this recipe. (API data missing.)</td></tr>';
    }


    // Construct the modal content
    modalBody.innerHTML = `
        <h2>${recipe.title}</h2>
        <img src="${recipe.image}" alt="${recipe.title}" class="modal-image">
        <p style="font-style: italic; color: #555;">Source: **${sourceName}** | Total Time: **${totalTime}** | Servings: **${recipe.servings || 'N/A'}**</p>

        <div class="detail-section">
            <h3><i class="fas fa-list-ul"></i> Ingredients</h3>
            <ul class="ingredients-list">${ingredientsHtml}</ul>
        </div>
        
        <div class="detail-section">
            <h3><i class="fas fa-cookie-cutter"></i> Cooking Procedure</h3>
            <ul class="procedure-list">${procedureHtml}</ul>
        </div>

        <div class="detail-section">
            <h3><i class="fas fa-heartbeat"></i> Nutritional Values (Per Serving)</h3>
            <table class="nutrition-table">
                <thead>
                    <tr><th>Nutrient</th><th>Amount</th></tr>
                </thead>
                <tbody>${nutritionHtml}</tbody>
            </table>
        </div>
        
        <button id="save-favorite-btn" class="elegant-btn" style="width: 100%; margin-top: 20px; background-color: #f39c12;">
            <i class="fas fa-star"></i> Save to Favorites
        </button>
    `;

    // Attach event listener to the dynamically created Save button
    document.getElementById('save-favorite-btn').addEventListener('click', () => {
        saveFavoriteRecipe(recipe.id);
    });

    recipeModal.style.display = 'block';
}

// Initial message on load
recipeResultsDiv.innerHTML = '<p class="info-message">Enter your ingredients and click **Find Recipes** to start your culinary journey! (Requires a valid Spoonacular API Key).</p>';