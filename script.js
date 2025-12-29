const API_BASE_URL = 'https://dragonball-api.com/api/characters';

document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const clearBtn = document.getElementById('clear-btn');
    const randomBtn = document.getElementById('random-btn');
    const raceFilter = document.getElementById('race-filter');
    const genderFilter = document.getElementById('gender-filter');
    const resultsContainer = document.getElementById('results-container');
    const loadingIndicator = document.getElementById('loading');
    const emptyState = document.getElementById('empty-state');
    const errorMessage = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    const submitQuizBtn = document.getElementById('submit-quiz');
    const quizForm = document.getElementById('quiz-form');
    const quizResultsDiv = document.getElementById('quiz-results');

    AOS.init();

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            document.querySelector(this.getAttribute('href')).scrollIntoView({
                behavior: 'smooth'
            });
        });
    });

    searchBtn.addEventListener('click', searchCharacters);
    searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') searchCharacters();
    });
    clearBtn.addEventListener('click', clearResults);
    randomBtn.addEventListener('click', getRandomCharacter);
    raceFilter.addEventListener('change', applyFilters);
    genderFilter.addEventListener('change', applyFilters);

    if (submitQuizBtn) {
        submitQuizBtn.addEventListener('click', processQuizResults);
    }

    initApp();

    function initApp() {
        fetchCharacters();
    }

    async function fetchCharacters(searchTerm = '', page = 1, limit = 100) {
        showLoading(true);
        hideError();
        
        try {
            let url = `${API_BASE_URL}?page=${page}&limit=${limit}`;
            
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`API retornou ${response.status} ${response.statusText}`);
            }
            
            const data = await response.json();
            
            if (data && data.items) {
                if (searchTerm) {
                    const normalizedSearchTerm = searchTerm.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                    
                    const filteredCharacters = data.items.filter(character => {
                        const normalizedName = character.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                        
                        return normalizedName.includes(normalizedSearchTerm);
                    });
                    
                    displayCharacters(filteredCharacters);
                } else {
                    displayCharacters(data.items);
                }
            } else {
                displayCharacters([]);
            }
        } catch (error) {
            console.error('Erro ao buscar personagens:', error);
            showError(error.message);
            displayCharacters([]);
        } finally {
            showLoading(false);
        }
    }

    function searchCharacters() {
        const searchTerm = searchInput.value.trim();
        fetchCharacters(searchTerm);
    }

    function applyFilters() {
        const searchTerm = searchInput.value.trim();
        const selectedRace = raceFilter.value;
        const selectedGender = genderFilter.value;
        
        if (!selectedRace && !selectedGender) {
            fetchCharacters(searchTerm);
            return;
        }
        
        showLoading(true);
        hideError();
        
        fetch(`${API_BASE_URL}?page=1&limit=100`)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`API retornou ${response.status} ${response.statusText}`);
                }
                return response.json();
            })
            .then(data => {
                if (!data.items || data.items.length === 0) {
                    displayCharacters([]);
                    return;
                }
                
                let filteredCharacters = data.items;
                
                if (searchTerm) {
                    const normalizedSearchTerm = searchTerm.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                    filteredCharacters = filteredCharacters.filter(character => {
                        const normalizedName = character.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                        return normalizedName.includes(normalizedSearchTerm);
                    });
                }
                
                if (selectedRace) {
                    filteredCharacters = filteredCharacters.filter(character => 
                        character.race === selectedRace
                    );
                }
                
                if (selectedGender) {
                    filteredCharacters = filteredCharacters.filter(character => 
                        character.gender === selectedGender
                    );
                }
                
                displayCharacters(filteredCharacters);
            })
            .catch(error => {
                console.error('Erro ao buscar e filtrar personagens:', error);
                showError(error.message);
                displayCharacters([]);
            })
            .finally(() => {
                showLoading(false);
            });
    }

    function displayCharacters(characters) {
        resultsContainer.innerHTML = '';
        
        if (characters.length === 0) {
            showEmptyState(true);
            return;
        }
        
        showEmptyState(false);
        
        characters.forEach(character => {
            const characterCard = createCharacterCard(character);
            resultsContainer.appendChild(characterCard);
        });
    }

    function createCharacterCard(character) {
        const colDiv = document.createElement('div');
        colDiv.className = 'col';
        
        const powerLevelDisplay = character.maxKi 
            ? `<div class="power-level mt-2">Nível de Poder: ${character.maxKi.toLocaleString()}</div>` 
            : '';
        
        const transformationsDisplay = character.transformations && character.transformations.length > 0
            ? `<div class="mt-2">
                <small class="text-muted">Transformações:</small>
                <div class="mt-1">
                    ${character.transformations.slice(0, 3).map(t => 
                        `<span class="stat-badge bg-warning bg-opacity-25 text-warning">${t.name}</span>`
                    ).join('')}
                    ${character.transformations.length > 3 ? 
                        `<span class="stat-badge bg-secondary">+${character.transformations.length - 3} mais</span>` : 
                        ''}
                </div>
              </div>`
            : '';
        
        const imageUrl = character.image || 'https://via.placeholder.com/300x400?text=Sem+Imagem';
        
        const affiliationDisplay = character.affiliation
            ? `<div class="mt-2">
                <small class="text-muted">Afiliação:</small>
                <div class="mt-1">
                    <span class="stat-badge bg-info bg-opacity-25 text-info">${character.affiliation}</span>
                </div>
              </div>`
            : '';
        
        colDiv.innerHTML = `
            <div class="card character-card h-100 bg-dark" data-race="${character.race || ''}" data-gender="${character.gender || ''}">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <span>${character.name}</span>
                    <span class="stat-badge ${getRaceBadgeClass(character.race)}">${translateRace(character.race) || 'Raça Desconhecida'}</span>
                </div>
                <div class="character-img-container">
                    <img src="${imageUrl}" class="character-img" alt="${character.name}" onerror="this.src='https://via.placeholder.com/300x400?text=Sem+Imagem'">
                </div>
                <div class="card-body">
                    <div class="d-flex flex-wrap">
                        <span class="stat-badge ${getGenderBadgeClass(character.gender)}">
                            <i class="fas ${getGenderIcon(character.gender)} me-1"></i> ${translateGender(character.gender) || 'Desconhecido'}
                        </span>
                        <span class="stat-badge bg-success bg-opacity-25 text-success">
                            <i class="fas fa-heart me-1"></i> ${character.maxHealth || 'N/A'} HP
                        </span>
                        <span class="stat-badge bg-danger bg-opacity-25 text-danger">
                            <i class="fas fa-fist-raised me-1"></i> ${character.maxStamina || 'N/A'} Estamina
                        </span>
                    </div>
                    
                    <p class="card-text mt-3">${translateDescription(character.description)}</p>
                    
                    ${powerLevelDisplay}
                    ${affiliationDisplay}
                    ${transformationsDisplay}
                </div>
                <div class="card-footer text-muted">
                    <small>Planeta de Origem: ${character.originPlanet || 'Desconhecido'}</small>
                </div>
            </div>
        `;
        
        return colDiv;
    }

    function getRandomCharacter() {
        showLoading(true);
        hideError();
        
        fetch(`${API_BASE_URL}?page=1&limit=100`)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`API retornou ${response.status} ${response.statusText}`);
                }
                return response.json();
            })
            .then(data => {
                if (!data.items || data.items.length === 0) {
                    throw new Error('Nenhum personagem encontrado');
                }
                
                const randomIndex = Math.floor(Math.random() * data.items.length);
                const randomCharacter = data.items[randomIndex];
                
                displayCharacters([randomCharacter]);
                
                searchInput.value = '';
                raceFilter.value = '';
                genderFilter.value = '';
            })
            .catch(error => {
                console.error('Erro ao buscar personagem aleatório:', error);
                showError(error.message);
            })
            .finally(() => {
                showLoading(false);
            });
    }

    function clearResults() {
        searchInput.value = '';
        raceFilter.value = '';
        genderFilter.value = '';
        fetchCharacters();
    }

    function showLoading(show) {
        loadingIndicator.classList.toggle('d-none', !show);
        if (show) {
            showEmptyState(false);
        }
    }

    function showEmptyState(show) {
        emptyState.classList.toggle('d-none', !show);
    }

    function showError(message) {
        errorText.textContent = message || 'Ocorreu um erro. Por favor, tente novamente.';
        errorMessage.classList.remove('d-none');
    }

    function hideError() {
        errorMessage.classList.add('d-none');
    }

    function getRaceBadgeClass(race) {
        const raceMap = {
            'Saiyan': 'bg-danger bg-opacity-25 text-danger',
            'Human': 'bg-primary bg-opacity-25 text-primary',
            'Namekian': 'bg-success bg-opacity-25 text-success',
            'Android': 'bg-secondary bg-opacity-25 text-secondary',
            'Frieza Race': 'bg-purple bg-opacity-25 text-purple',
            'Majin': 'bg-pink bg-opacity-25 text-pink',
            'God': 'bg-warning bg-opacity-25 text-warning',
            'Angel': 'bg-info bg-opacity-25 text-info'
        };
        
        return raceMap[race] || 'bg-secondary bg-opacity-25 text-secondary';
    }

    function getGenderBadgeClass(gender) {
        const genderMap = {
            'Male': 'bg-primary bg-opacity-25 text-primary',
            'Female': 'bg-pink bg-opacity-25 text-pink',
            'Unknown': 'bg-secondary bg-opacity-25 text-secondary'
        };
        
        return genderMap[gender] || 'bg-secondary bg-opacity-25 text-secondary';
    }

    function getGenderIcon(gender) {
        const iconMap = {
            'Male': 'fa-mars',
            'Female': 'fa-venus',
            'Unknown': 'fa-question'
        };
        
        return iconMap[gender] || 'fa-question';
    }

    function translateRace(race) {
        const translations = {
            'Saiyan': 'Saiyajin',
            'Human': 'Humano',
            'Namekian': 'Namekuseijin',
            'Android': 'Androide',
            'Frieza Race': 'Raça Freeza',
            'Majin': 'Majin',
            'God': 'Deus',
            'Angel': 'Anjo'
        };
        return translations[race] || race;
    }

    function translateGender(gender) {
        const translations = {
            'Male': 'Masculino',
            'Female': 'Feminino',
            'Unknown': 'Desconhecido'
        };
        return translations[gender] || gender;
    }
    
    function translateDescription(description) {
        if (!description) return 'Nenhuma descrição disponível.';
        
        if (description.includes('El protagonista de la serie')) {
            return 'O protagonista da série, conhecido por seu grande poder e personalidade amigável. Originalmente enviado à Terra como um infante violento com a missão de conquistá-la. No entanto, ao cair de um penhasco, ele se transformou em um indivíduo gentil que quase morreu, mas alterou sua memória e anulou todos os instintos violentos de sua espécie, o que o fez desenvolver um coração puro e bondoso, mas preservando todos os poderes de sua raça. Contudo, na nova continuidade de Dragon Ball, estabelece-se que ele foi enviado por seus pais com o objetivo de sobreviver a todo custo à destruição de seu planeta por parte de Freeza. Mais tarde, Kakarot, agora conhecido como Son Goku, se tornaria o príncipe consorte do Monte Fry-pan e líder dos Guerreiros Z, assim como o maior defensor da Terra e do Universo 7, conseguindo mantê-los a salvo da destruição em inúmeras ocasiões, apesar de não se considerar a si mesmo como um herói ou salvador.';
        }
        else if (description.includes('Príncipe de los Saiyans')) {
            return 'Príncipe dos Saiyajins, inicialmente um vilão, mas depois se une aos Guerreiros Z. Apesar de no início de Dragon Ball Z, Vegeta cumprir um papel antagônico, pouco depois decide se rebelar contra o Império de Freeza, tornando-se um aliado chave para os Guerreiros Z. Com o passar do tempo iria mudar sua maneira de ser, optando por permanecer e viver na Terra para lutar ao lado contra as inimigas adversidades que teriam que superar. Junto com Piccolo, ele é um dos antigos inimigos de Goku que evoluiu até se tornar um herói ao longo do transcurso de sua história, tornando-se assim no deuteragonista da série.';
        }
        else if (description.includes('namekiano que surgió tras ser creado')) {
            return 'É um namekuseijin que surgiu após ser criado nos últimos momentos de vida de seu pai, sendo sua atual reencarnação. Ainda que no princípio foi um arquinimigo de Son Goku, com o passar do tempo foi transformando-se em um ser bondadoso e membro importante dos Guerreiros Z. Através do tempo, também começou a tomar carinho a seu discípulo Son Gohan, a quem vê como uma espécie de "sobrinho" e formando um laço de amizade com este.';
        }
        else if (description.includes('El primer hijo de Son Goku')) {
            return 'O primeiro filho de Son Goku e Chi-Chi. Desde jovem demonstrou um potencial incrível que se manifestava principalmente em momentos de grande raiva. Durante sua infância, foi treinado por Piccolo e desde então desenvolveu uma forte amizade com ele. Inicialmente muito tímido e estudioso, com o tempo Gohan se tornou um guerreiro determinado e eventualmente o protetor da Terra após a morte de seu pai na batalha contra Cell. Como adulto, tornou-se um acadêmico, mantendo sua identidade de guerreiro como o Grande Saiyaman quando necessário.';
        }
        else if (description.includes('personaje femenino principal de Dragon Ball')) {
            return 'Personagem feminina principal de Dragon Ball e filha do Dr. Brief, fundador da Corporação Cápsula. Inteligente e tecnologicamente avançada, Bulma é responsável por criar muitos dispositivos úteis ao longo da série, incluindo o radar do dragão que detecta as esferas do dragão. Inicialmente começou como uma aventureira em busca das esferas do dragão, eventualmente conhecendo Goku e se tornando sua primeira amiga. Mais tarde, desenvolve um relacionamento com Vegeta, com quem tem dois filhos: Trunks e Bra.';
        }
        else if (description.includes('mejor amigo de Son Goku')) {
            return 'Melhor amigo de Son Goku e um dos guerreiros Z mais leais. Apesar de não ter o poder dos Saiyajins, é considerado o humano mais forte do universo. Começou como rival de Goku durante o treinamento com o Mestre Kame, mas logo se tornaram melhores amigos. Kuririn passou por várias mortes e ressurreições ao longo da série, sendo sempre um personagem determinado e corajoso que nunca desiste, mesmo diante de adversários muito mais fortes. Eventualmente se casa com a Androide 18 e tem uma filha chamada Marron.';
        }
        else if (description.includes('El emperador del mal')) {
            return 'O imperador do mal e um dos vilões mais emblemáticos da série. Líder de uma poderosa organização interplanetária, Freeza é responsável pela destruição do Planeta Vegeta e pelo quase extermínio da raça Saiyajin. Extremamente poderoso e cruel, possui várias formas que aumentam gradativamente seu poder de luta. Após ser derrotado por Goku em Namek, retorna várias vezes ao longo da série, inclusive como aliado temporário no Torneio do Poder em Dragon Ball Super. É conhecido por sua personalidade sádica e refinada, além de seu imenso poder destrutivo.';
        }
        else if (description.includes('androide creado por el Dr. Gero')) {
            return 'Androide criado pelo Dr. Gero a partir das células dos guerreiros mais poderosos do universo, incluindo Goku, Vegeta, Piccolo e Freeza. Possui a capacidade de absorver outros seres para aumentar seu poder, especialmente os androides 17 e 18, o que o leva a sua forma perfeita. Cell é um vilão extremamente inteligente e calculista, que adora demonstrar sua superioridade. Organizou o "Torneio de Cell" para testar suas habilidades contra os guerreiros mais fortes da Terra, sendo finalmente derrotado por Gohan em sua forma de Super Saiyajin 2.';
        }
        else if (description.includes('criatura mágica creada por el')) {
            return 'Criatura mágica criada pelo mago Bibidi há milhões de anos, Majin Buu é um ser de poder extraordinário capaz de destruir planetas inteiros. Inicialmente aparece como uma entidade infantil e ingênua que gosta de transformar suas vítimas em doces, mas possui múltiplas formas e personalidades. Ao absorver o Supremo Kaiohshin do Leste, ganhou traços de bondade, enquanto sua versão maligna conhecida como Kid Buu representa a encarnação do caos e destruição. Após ser derrotado, sua versão boa (Buu Gordo) permanece na Terra como amigo de Mr. Satan e posteriormente se torna um aliado dos Guerreiros Z.';
        }
        
        if (description.match(/[áéíóúñ¿¡]/i)) {
            return description
                .replace(/El /g, 'O ')
                .replace(/La /g, 'A ')
                .replace(/Los /g, 'Os ')
                .replace(/Las /g, 'As ')
                .replace(/del /g, 'do ')
                .replace(/de la /g, 'da ')
                .replace(/y /g, 'e ')
                .replace(/con /g, 'com ')
                .replace(/en /g, 'em ')
                .replace(/es /g, 'é ')
                .replace(/son /g, 'são ')
                .replace(/está /g, 'está ')
                .replace(/están /g, 'estão ')
                .replace(/para /g, 'para ')
                .replace(/por /g, 'por ')
                .replace(/pero /g, 'mas ')
                .replace(/si /g, 'se ')
                .replace(/cuando /g, 'quando ')
                .replace(/como /g, 'como ')
                .replace(/donde /g, 'onde ')
                .replace(/quien /g, 'quem ')
                .replace(/que /g, 'que ')
                .replace(/tiene /g, 'tem ')
                .replace(/tienen /g, 'têm ')
                .replace(/su /g, 'seu ')
                .replace(/sus /g, 'seus ')
                .replace(/muy /g, 'muito ')
                .replace(/mucho /g, 'muito ')
                .replace(/mucha /g, 'muita ')
                .replace(/muchos /g, 'muitos ')
                .replace(/muchas /g, 'muitas ')
                .replace(/gran /g, 'grande ')
                .replace(/grande /g, 'grande ')
                .replace(/hasta /g, 'até ')
                .replace(/también /g, 'também ')
                .replace(/siempre /g, 'sempre ')
                .replace(/nunca /g, 'nunca ')
                .replace(/después /g, 'depois ')
                .replace(/antes /g, 'antes ')
                .replace(/durante /g, 'durante ')
                .replace(/entre /g, 'entre ')
                .replace(/sobre /g, 'sobre ')
                .replace(/bajo /g, 'sob ')
                .replace(/sin /g, 'sem ')
                .replace(/contra /g, 'contra ')
                .replace(/cada /g, 'cada ')
                .replace(/todo /g, 'todo ')
                .replace(/nada /g, 'nada ')
                .replace(/algo /g, 'algo ')
                .replace(/alguien /g, 'alguém ')
                .replace(/nadie /g, 'ninguém ')
                .replace(/aunque /g, 'embora ')
                .replace(/sino /g, 'senão ')
                .replace(/entonces /g, 'então ')
                .replace(/luego /g, 'logo ')
                .replace(/desde /g, 'desde ')
                .replace(/Saiyano/g, 'Saiyajin')
                .replace(/Saiyanos/g, 'Saiyajins')
                .replace(/Guerreros Z/g, 'Guerreiros Z')
                .replace(/Namekiano/g, 'Namekuseijin')
                .replace(/Namekusei/g, 'Namekusei')
                .replace(/Androide/g, 'Androide')
                .replace(/Kaiō del Norte/g, 'Kaioh do Norte')
                .replace(/Kaiō/g, 'Kaioh')
                .replace(/Kaiōshin/g, 'Kaioshin')
                .replace(/Esferas del Dragón/g, 'Esferas do Dragão')
                .replace(/Maestro Roshi/g, 'Mestre Kame')
                .replace(/Maestro Karin/g, 'Mestre Karin')
                .replace(/Capsule Corporation/g, 'Corporação Cápsula')
                .replace(/Escuela Tortuga/g, 'Escola Tartaruga')
                .replace(/Rey Demonio Piccolo/g, 'Rei Demônio Piccolo')
                .replace(/Piccolo Daimaō/g, 'Piccolo Daimaoh')
                .replace(/Planeta Vegeta/g, 'Planeta Vegeta')
                .replace(/el Universo/g, 'o Universo')
                .replace(/la Tierra/g, 'a Terra')
                .replace(/Torneo de Artes Marciales/g, 'Torneio de Artes Marciais')
                .replace(/Torneo del Poder/g, 'Torneio do Poder')
                .replace(/Torneo de Cell/g, 'Torneio de Cell')
                .replace(/Super Saiyano/g, 'Super Saiyajin')
                .replace(/Dios Super Saiyano/g, 'Deus Super Saiyajin')
                .replace(/Super Saiyano Azul/g, 'Super Saiyajin Azul')
                .replace(/Ultra Instinto/g, 'Instinto Superior')
                .replace(/Genki Dama/g, 'Genki Dama')
                .replace(/Kaio-ken/g, 'Kaioken')
                .replace(/Makankosappo/g, 'Makankosappo')
                .replace(/Kamehameha/g, 'Kamehameha')
                .replace(/Final Flash/g, 'Final Flash')
                .replace(/Fusión/g, 'Fusão')
                .replace(/Potara/g, 'Potara')
                .replace(/Shenlong/g, 'Shenlong')
                .replace(/Porunga/g, 'Porunga');
        }
        
        return description;
    }

    function processQuizResults(e) {
        e.preventDefault();
        
        const formData = new FormData(quizForm);
        const favoriteChar = formData.get('favorite-char');
        const knowledgeLevel = formData.get('knowledge-level');
        const favoriteTransformation = formData.get('favorite-transformation');
        const favoriteSaga = formData.get('favorite-saga');
        const favoriteTechnique = formData.get('favorite-technique');
        const watchYear = formData.get('watch-year');
        const fusionPair = formData.get('fusion-pair');
        const bestVillain = formData.get('best-villain');
        const collector = formData.get('collector');
        const collectionItems = formData.getAll('collection-items');
        const dragonWish = formData.get('dragon-wish');
        const gtOpinion = formData.get('gt-opinion');
        const gamesPlayed = formData.get('games-played');
        const favoriteGame = formData.get('favorite-game');
        const franchiseOpinion = formData.get('franchise-opinion');
        const newSeries = formData.get('new-series');
        const favoriteUniverse = formData.get('favorite-universe');
        const powerScaling = formData.get('power-scaling');
        const villainCharacteristic = formData.get('villain-characteristic');
        const dbImprove = formData.get('db-improve');
        
        let score = 0;
        
        if (favoriteChar) score += 3;
        if (knowledgeLevel) score += parseInt(knowledgeLevel) || 0;
        if (favoriteTransformation) score += 3;
        if (favoriteSaga) score += 3;
        if (favoriteTechnique) score += 2;
        if (watchYear) score += 2;
        if (fusionPair) score += 3;
        if (bestVillain) score += 2;
        if (collector === 'yes') score += 4;
        if (collector === 'few') score += 2;
        if (collectionItems && collectionItems.length > 0) score += Math.min(collectionItems.length, 5);
        if (dragonWish) score += 3;
        if (gtOpinion) score += 2;
        if (gamesPlayed === 'many') score += 4;
        if (gamesPlayed === 'few') score += 2;
        if (gamesPlayed === 'one') score += 1;
        if (favoriteGame) score += 2;
        
        if (franchiseOpinion) score += 3;
        if (newSeries) score += 2;
        if (favoriteUniverse) score += 3;
        if (powerScaling) score += 2;
        if (villainCharacteristic) score += 3;
        if (dbImprove && dbImprove.length > 15) score += 5;
        
        const maxScore = 80;
        
        let level = "Iniciante";
        let badge = "🔰";
        
        if (score > maxScore * 0.2) {
            level = "Fã Casual";
            badge = "📺";
        }
        if (score > maxScore * 0.4) {
            level = "Fã Dedicado";
            badge = "🌟";
        }
        if (score > maxScore * 0.6) {
            level = "Super Fã";
            badge = "⭐";
        }
        if (score > maxScore * 0.75) {
            level = "Z Fighter";
            badge = "🐉";
        }
        if (score > maxScore * 0.85) {
            level = "Super Saiyajin";
            badge = "🔥";
        }
        if (score > maxScore * 0.95) {
            level = "Super Saiyajin Lendário";
            badge = "✨";
        }
        
        quizResultsDiv.innerHTML = `
            <div class="alert alert-success" role="alert">
                <h4 class="alert-heading">${badge} Formulário enviado com sucesso!</h4>
                <p>Seu nível como fã de Dragon Ball: <strong>${level}</strong></p>
                <p>Pontuação: ${score}/${maxScore}</p>
                <hr>
                <p class="mb-0">Obrigado por compartilhar seu conhecimento sobre Dragon Ball! Você demonstrou ser um verdadeiro conhecedor do universo criado por Akira Toriyama.</p>
            </div>
        `;
        
        quizResultsDiv.classList.remove('d-none');
    }
});