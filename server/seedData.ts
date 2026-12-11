import { estimateCostPerServing } from './pricing.ts';
import { MORE_SEED_RECIPES } from './seedMore.ts';
import type { Recipe } from './types.ts';

const BASE_SEED_RECIPES: Omit<Recipe, 'id' | 'createdAt' | 'isPublished'>[] = [
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Запечений лосось з кіноа та броколі',
    description:
      'Збалансована страва з високим вмістом омега-3 жирних кислот, якісного білка та складних вуглеводів для стабільної енергії.',
    imageUrl: '/recipe-photos/zapechenyi-losos-z-kinoa-ta-brokoli.jpg',
    mealType: 'dinner',
    prepTimeMinutes: 30,
    servings: 2,
    calories: 540,
    proteinG: 38,
    fatG: 26,
    carbsG: 36,
    estimatedCostUah: 260,
    diets: ['standard', 'mediterranean', 'gluten_free', 'lactose_free'],
    allergens: ['риба'],
    ingredients: [
      { name: 'лосось', quantity: 260, unit: 'г' },
      { name: 'кіноа', quantity: 120, unit: 'г' },
      { name: 'броколі', quantity: 200, unit: 'г' },
      { name: 'авокадо', quantity: 1, unit: 'шт' },
      { name: 'лимон', quantity: 0.5, unit: 'шт' },
      { name: 'оливкова олія', quantity: 15, unit: 'мл' },
    ],
    steps: [
      'Розігрійте духовку до 190°C і застеліть деко пергаментом.',
      'Промийте кіноа та відваріть у підсоленій воді 15 хвилин до м’якості.',
      'Змастіть філе лосося оливковою олією, полийте лимонним соком, додайте сіль і кріп. Запікайте 15 хвилин.',
      'Приготуйте суцвіття броколі на парі 5 хвилин і подавайте разом із кіноа та скибочками авокадо.',
    ],
  },
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Боул з куркою гриль, гречкою та яйцем',
    description:
      'Поживний високобілковий обід із гречаною крупою, свіжими овочами та ніжним йогуртово-трав’яним соусом.',
    imageUrl: '/recipe-photos/boul-z-kurkoiu-hryl-hrechkoiu-ta-iaitsem.jpg',
    mealType: 'lunch',
    prepTimeMinutes: 25,
    servings: 1,
    calories: 490,
    proteinG: 42,
    fatG: 16,
    carbsG: 44,
    estimatedCostUah: 135,
    diets: ['standard', 'gluten_free'],
    allergens: ['яйця', 'лактоза'],
    ingredients: [
      { name: 'куряче філе', quantity: 160, unit: 'г' },
      { name: 'гречка', quantity: 80, unit: 'г' },
      { name: 'яйце', quantity: 1, unit: 'шт' },
      { name: 'огірок', quantity: 80, unit: 'г' },
      { name: 'томати чері', quantity: 70, unit: 'г' },
      { name: 'грецький йогурт', quantity: 40, unit: 'г' },
      { name: 'шпинат', quantity: 30, unit: 'г' },
    ],
    steps: [
      'Відваріть гречку у співвідношенні 1:2 до розсипчастості.',
      'Приправте куряче філе орегано та сіллю, обсмажте на гриль-сковороді по 4 хвилини з кожного боку.',
      'Зваріть яйце м’яко (6 хвилин після закипання) та охолодіть у холодній воді.',
      'Зберіть боул: викладіть шпинат, гречку, нарізану курку, огірок, томати й заправте йогуртом із зеленню.',
    ],
  },
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Вівсянка з ягодами, насінням чіа та мигдалем',
    description:
      'Швидкий теплий сніданок із повільними вуглеводами, антиоксидантами та корисними жирами.',
    imageUrl: '/recipe-photos/vivsianka-z-iahodamy-nasinniam-chia-ta-myhdalem.jpg',
    mealType: 'breakfast',
    prepTimeMinutes: 12,
    servings: 1,
    calories: 370,
    proteinG: 14,
    fatG: 12,
    carbsG: 52,
    estimatedCostUah: 75,
    diets: ['vegetarian', 'vegan', 'lactose_free', 'mediterranean'],
    allergens: ['горіхи', 'глютен'],
    ingredients: [
      { name: 'вівсянка', quantity: 70, unit: 'г' },
      { name: 'лохина', quantity: 50, unit: 'г' },
      { name: 'малина', quantity: 40, unit: 'г' },
      { name: 'насіння чіа', quantity: 10, unit: 'г' },
      { name: 'мигдаль', quantity: 15, unit: 'г' },
      { name: 'мед', quantity: 10, unit: 'г' },
    ],
    steps: [
      'Залийте вівсяні пластівці водою або рослинним молоком у пропорції 1:2,5 та варіть 7 хвилин.',
      'Перекладіть готову кашу в глибоку тарілку.',
      'Додайте свіжі ягоди, посипте насінням чіа та підсушеними мигдалевими пластівцями.',
      'За бажанням полийте чайною ложкою меду перед подачею.',
    ],
  },
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Кокосове карі з червоної сочевиці та шпинату',
    description:
      'Ароматна рослинна страва з високим вмістом рослинного білка та заліза, ідеальна для ситного веганського обіду.',
    imageUrl: '/recipe-photos/kokosove-kari-z-chervonoi-sochevytsi-ta-shpynatu.jpg',
    mealType: 'lunch',
    prepTimeMinutes: 28,
    servings: 2,
    calories: 440,
    proteinG: 21,
    fatG: 15,
    carbsG: 55,
    estimatedCostUah: 95,
    diets: ['vegetarian', 'vegan', 'gluten_free', 'lactose_free'],
    allergens: [],
    ingredients: [
      { name: 'червона сочевиця', quantity: 160, unit: 'г' },
      { name: 'шпинат', quantity: 80, unit: 'г' },
      { name: 'кокосове молоко', quantity: 150, unit: 'мл' },
      { name: 'рис басматі', quantity: 120, unit: 'г' },
      { name: 'цибуля', quantity: 1, unit: 'шт' },
      { name: 'часник', quantity: 2, unit: 'зубчики' },
    ],
    steps: [
      'Обсмажте подрібнену цибулю та часник з куркумою та спеціями карі 3 хвилини.',
      'Додайте промиту червону сочевицю, кокосове молоко та 250 мл води. Тушкуйте 15 хвилин.',
      'Паралельно відваріть рис басматі до готовності.',
      'Наприкінці додайте свіжий шпинат, перемішайте на теплому вогні 2 хвилини та подавайте з рисом.',
    ],
  },
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Медальйони з індички з овочами гриль',
    description:
      'Легка та низьковуглеводна вечеря з ніжного м’яса індички, запеченого кабачка та солодкого перцю.',
    imageUrl: '/recipe-photos/medaliony-z-indychky-z-ovochamy-hryl.jpg',
    mealType: 'dinner',
    prepTimeMinutes: 22,
    servings: 2,
    calories: 380,
    proteinG: 44,
    fatG: 16,
    carbsG: 14,
    estimatedCostUah: 175,
    diets: ['standard', 'keto', 'gluten_free', 'lactose_free', 'mediterranean'],
    allergens: [],
    ingredients: [
      { name: 'філе індички', quantity: 320, unit: 'г' },
      { name: 'кабачок', quantity: 200, unit: 'г' },
      { name: 'болгарський перець', quantity: 150, unit: 'г' },
      { name: 'червона цибуля', quantity: 80, unit: 'г' },
      { name: 'оливкова олія', quantity: 15, unit: 'мл' },
      { name: 'чебрець', quantity: 5, unit: 'г' },
    ],
    steps: [
      'Наріжте філе індички медальйонами завтовшки 2 см, посоліть та додайте чебрець.',
      'Обсмажте медальйони по 3–4 хвилини з кожного боку до золотистої скоринки.',
      'На тій же сковороді швидко підрум’яньте нарізані кабачки, перець і цибулю.',
      'Подавайте одразу, скропивши краплею оливкової олії.',
    ],
  },
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Тост із авокадо та яйцем пашот',
    description:
      'Класичний збалансований сніданок на цільнозерновому хлібі з корисними мононенасиченими жирами.',
    imageUrl: '/recipe-photos/tost-iz-avokado-ta-iaitsem-pashot.jpg',
    mealType: 'breakfast',
    prepTimeMinutes: 15,
    servings: 1,
    calories: 410,
    proteinG: 18,
    fatG: 24,
    carbsG: 31,
    estimatedCostUah: 88,
    diets: ['standard', 'vegetarian', 'lactose_free', 'mediterranean'],
    allergens: ['глютен', 'яйця', 'кунжут'],
    ingredients: [
      { name: 'цільнозерновий хліб', quantity: 2, unit: 'скибки' },
      { name: 'авокадо', quantity: 1, unit: 'шт' },
      { name: 'яйце', quantity: 2, unit: 'шт' },
      { name: 'лимон', quantity: 0.25, unit: 'шт' },
      { name: 'кунжут', quantity: 5, unit: 'г' },
    ],
    steps: [
      'Підсушіть скибки хліба на сухій сковороді або в тостері до хрусткості.',
      'Розімніть м’якоть авокадо виделкою з лимонним соком і дрібкою солі.',
      'Приготуйте яйця пашот у ледь киплячій воді впродовж 3 хвилин.',
      'Намажте авокадо на тости, викладіть зверху яйця пашот і посипте кунжутом.',
    ],
  },
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Середземноморський салат з фетою та оливками',
    description:
      'Освіжаючий салат зі свіжих овочів, грецького сиру фета та оливок Каламата, заправлений оливковою олією.',
    imageUrl: '/recipe-photos/seredzemnomorskyi-salat-z-fetoiu-ta-olyvkamy.jpg',
    mealType: 'dinner',
    prepTimeMinutes: 10,
    servings: 1,
    calories: 320,
    proteinG: 11,
    fatG: 26,
    carbsG: 11,
    estimatedCostUah: 92,
    diets: ['vegetarian', 'keto', 'gluten_free', 'mediterranean'],
    allergens: ['лактоза'],
    ingredients: [
      { name: 'огірок', quantity: 120, unit: 'г' },
      { name: 'томати', quantity: 150, unit: 'г' },
      { name: 'сир фета', quantity: 80, unit: 'г' },
      { name: 'оливки', quantity: 40, unit: 'г' },
      { name: 'червона цибуля', quantity: 30, unit: 'г' },
      { name: 'оливкова олія', quantity: 15, unit: 'мл' },
    ],
    steps: [
      'Наріжте великими шматочками свіжі огірки та стиглі томати.',
      'Додайте тонкі півкільця червоної цибулі та цілі оливки.',
      'Зверху викладіть скибку сиру фета, посипте сушеним орегано.',
      'Полийте якісною оливковою олією першого віджиму.',
    ],
  },
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Ягідний смузі-боул з грецьким йогуртом та гранолою',
    description:
      'Швидкий перекус або легкий сніданок із високим вмістом білка, пробіотиків та вітамінів.',
    imageUrl: '/recipe-photos/iahidnyi-smuzi-boul-z-hretskym-iohurtom-ta-hranoloiu.jpg',
    mealType: 'snack',
    prepTimeMinutes: 8,
    servings: 1,
    calories: 295,
    proteinG: 16,
    fatG: 9,
    carbsG: 38,
    estimatedCostUah: 65,
    diets: ['standard', 'vegetarian'],
    allergens: ['лактоза', 'глютен', 'горіхи'],
    ingredients: [
      { name: 'грецький йогурт', quantity: 180, unit: 'г' },
      { name: 'лохина', quantity: 60, unit: 'г' },
      { name: 'банан', quantity: 0.5, unit: 'шт' },
      { name: 'гранола', quantity: 35, unit: 'г' },
      { name: 'гарбузове насіння', quantity: 10, unit: 'г' },
    ],
    steps: [
      'Збийте в блендері половину ягід, половинку банана та грецький йогурт до густої однорідної маси.',
      'Перелийте смузі у глибоку миску.',
      'Прикрасьте кружальцями банана, рештою ягід, хрусткою гранолою та гарбузовим насінням.',
    ],
  },
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Кето-омлет зі шпинатом, яйцями та авокадо',
    description:
      'Мінімум вуглеводів і максимум корисних жирів та білка — ідеальний бюджетний сніданок або вечеря.',
    imageUrl: '',
    mealType: 'breakfast',
    prepTimeMinutes: 10,
    servings: 1,
    calories: 390,
    proteinG: 22,
    fatG: 31,
    carbsG: 6,
    estimatedCostUah: 62,
    diets: ['vegetarian', 'keto', 'gluten_free', 'lactose_free'],
    allergens: ['яйця'],
    ingredients: [
      { name: 'яйце', quantity: 3, unit: 'шт' },
      { name: 'шпинат', quantity: 50, unit: 'г' },
      { name: 'авокадо', quantity: 0.5, unit: 'шт' },
      { name: 'оливкова олія', quantity: 10, unit: 'мл' },
    ],
    steps: [
      'Злегка збийте яйця з сіллю та перцем.',
      'Притушкуйте шпинат на оливковій олії 1 хвилину, влийте яйця та готуйте під кришкою 4 хвилини.',
      'Подавайте зі скибочками стиглого авокадо.',
    ],
  },
  {
    authorId: null,
    authorName: 'Шеф Reciptizer',
    title: 'Бюджетний салат з гречкою, огірком та яйцем',
    description:
      'Проста домашня страва із базових продуктів, які майже завжди є на кухні.',
    imageUrl: '',
    mealType: 'lunch',
    prepTimeMinutes: 18,
    servings: 1,
    calories: 310,
    proteinG: 15,
    fatG: 11,
    carbsG: 38,
    estimatedCostUah: 48,
    diets: ['standard', 'vegetarian', 'gluten_free', 'lactose_free'],
    allergens: ['яйця'],
    ingredients: [
      { name: 'гречка', quantity: 80, unit: 'г' },
      { name: 'яйце', quantity: 2, unit: 'шт' },
      { name: 'огірок', quantity: 100, unit: 'г' },
      { name: 'оливкова олія', quantity: 10, unit: 'мл' },
    ],
    steps: [
      'Відваріть гречку та яйця круто.',
      'Наріжте яйця та огірок кубиками, змішайте з теплою або охолодженою гречкою.',
      'Заправте олією, посоліть та додайте свіжої зелені.',
    ],
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Чіа-пудинг з кокосовим молоком та манго",
    "description": "Ніжний холодний десерт без цукру та лактози, який готується з вечора й чекає вас зранку.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 10,
    "servings": 2,
    "calories": 255,
    "proteinG": 6,
    "fatG": 14,
    "carbsG": 26,
    "estimatedCostUah": 70,
    "diets": [
      "vegetarian",
      "vegan",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "насіння чіа",
        "quantity": 40,
        "unit": "г"
      },
      {
        "name": "кокосове молоко",
        "quantity": 200,
        "unit": "мл"
      },
      {
        "name": "манго",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "кленовий сироп",
        "quantity": 15,
        "unit": "мл"
      }
    ],
    "steps": [
      "Змішайте насіння чіа, кокосове молоко та кленовий сироп.",
      "Через 10 хвилин ще раз добре перемішайте, щоб не утворилися грудки.",
      "Накрийте та поставте в холодильник мінімум на 4 години або на ніч.",
      "Подавайте, викладаючи зверху шматочки свіжого манго."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Запечені яблука з корицею та горіхами",
    "description": "Тепле домашнє лакомство з натуральною солодкістю фруктів, медом і хрусткими волоськими горіхами.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 30,
    "servings": 2,
    "calories": 230,
    "proteinG": 3,
    "fatG": 9,
    "carbsG": 34,
    "estimatedCostUah": 55,
    "diets": [
      "vegetarian",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [
      "горіхи"
    ],
    "ingredients": [
      {
        "name": "яблуко",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "волоські горіхи",
        "quantity": 20,
        "unit": "г"
      },
      {
        "name": "мед",
        "quantity": 15,
        "unit": "г"
      },
      {
        "name": "кориця",
        "quantity": 2,
        "unit": "г"
      },
      {
        "name": "родзинки",
        "quantity": 20,
        "unit": "г"
      }
    ],
    "steps": [
      "Розігрійте духовку до 180°C. Вийміть із яблук серцевину, не прорізаючи дно.",
      "Змішайте подрібнені горіхи, родзинки, мед і корицю та наповніть яблука.",
      "Запікайте 20–25 хвилин до м’якості.",
      "Подавайте теплими, полийте соком, що утворився на деці."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Банановий нікрім з какао",
    "description": "Густе «морозиво» з заморожених бананів без цукру, вершків і морозильної машини.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 8,
    "servings": 2,
    "calories": 140,
    "proteinG": 3,
    "fatG": 1,
    "carbsG": 30,
    "estimatedCostUah": 40,
    "diets": [
      "vegetarian",
      "vegan",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "банан",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "какао-порошок",
        "quantity": 10,
        "unit": "г"
      },
      {
        "name": "рослинне молоко",
        "quantity": 30,
        "unit": "мл"
      }
    ],
    "steps": [
      "Заздалегідь наріжте банани колесами та заморозьте щонайменше на 4 години.",
      "Збийте заморожені банани з какао і молоком у блендері до кремової консистенції.",
      "Одразу подавайте або ненадовго поставте в морозилку для щільнішої текстури."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Йогуртовий десерт з ягодами та медом",
    "description": "Легкий білковий десерт із грецького йогурту й свіжих ягід, готовий за 10 хвилин.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 10,
    "servings": 2,
    "calories": 165,
    "proteinG": 14,
    "fatG": 4,
    "carbsG": 18,
    "estimatedCostUah": 80,
    "diets": [
      "vegetarian",
      "gluten_free"
    ],
    "allergens": [
      "лактоза"
    ],
    "ingredients": [
      {
        "name": "грецький йогурт",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "малина",
        "quantity": 100,
        "unit": "г"
      },
      {
        "name": "лохина",
        "quantity": 80,
        "unit": "г"
      },
      {
        "name": "мед",
        "quantity": 20,
        "unit": "г"
      }
    ],
    "steps": [
      "Змішайте грецький йогурт із медом до однорідності.",
      "Половину ягід розімніть виделкою до пюре.",
      "У склянки пошарово викладіть йогурт і ягідне пюре.",
      "Прикрасьте цілими ягодами та охолодіть 15 хвилин перед подачею."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Вівсяне печиво з бананом",
    "description": "Домашнє печиво лише з трьох-чотирьох інгредієнтів — без борошна, цукру та масла.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 25,
    "servings": 6,
    "calories": 155,
    "proteinG": 4,
    "fatG": 5,
    "carbsG": 24,
    "estimatedCostUah": 60,
    "diets": [
      "vegetarian",
      "vegan",
      "lactose_free"
    ],
    "allergens": [
      "глютен"
    ],
    "ingredients": [
      {
        "name": "вівсяні пластівці",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "банан",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "родзинки",
        "quantity": 40,
        "unit": "г"
      },
      {
        "name": "кориця",
        "quantity": 3,
        "unit": "г"
      },
      {
        "name": "кокосова олія",
        "quantity": 20,
        "unit": "г"
      }
    ],
    "steps": [
      "Розігрійте духовку до 180°C та застеліть деко пергаментом.",
      "Розімніть банани виделкою, додайте пластівці, родзинки, корицю та розтоплену олію.",
      "Сформуйте ложкою 12 невеликих печив і злегка придавіть.",
      "Випікайте 15 хвилин до золотистого кольору та дайте охолонути."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Фруктовий салат з медом та м’ятою",
    "description": "Свіжий десерт із сезонних фруктів, який готується за 10 хвилин.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 10,
    "servings": 2,
    "calories": 150,
    "proteinG": 2,
    "fatG": 0,
    "carbsG": 35,
    "estimatedCostUah": 90,
    "diets": [
      "vegetarian",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "яблуко",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "апельсин",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "ківі",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "банан",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "мед",
        "quantity": 10,
        "unit": "г"
      },
      {
        "name": "м’ята",
        "quantity": 5,
        "unit": "г"
      }
    ],
    "steps": [
      "Наріжте яблуко, ківі та банан кубиками, апельсин розділіть на часточки.",
      "Змішайте фрукти в мисці та полийте медом із краплею апельсинового соку.",
      "Посипте дрібно нарізаною м’ятою та подавайте одразу."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Шакшука з перцем та яйцями",
    "description": "Східний сніданок: яйця, зварені в пряному томатному соусі з болгарським перцем.",
    "imageUrl": "",
    "mealType": "breakfast",
    "prepTimeMinutes": 25,
    "servings": 2,
    "calories": 230,
    "proteinG": 14,
    "fatG": 13,
    "carbsG": 14,
    "estimatedCostUah": 85,
    "diets": [
      "vegetarian",
      "gluten_free",
      "lactose_free",
      "mediterranean"
    ],
    "allergens": [
      "яйця"
    ],
    "ingredients": [
      {
        "name": "яйце",
        "quantity": 4,
        "unit": "шт"
      },
      {
        "name": "томати",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "болгарський перець",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "часник",
        "quantity": 2,
        "unit": "зубчики"
      },
      {
        "name": "паприка",
        "quantity": 3,
        "unit": "г"
      },
      {
        "name": "оливкова олія",
        "quantity": 15,
        "unit": "мл"
      }
    ],
    "steps": [
      "Обсмажте нарізану цибулю та перець на оливковій олії 5 хвилин, додайте часник і паприку.",
      "Додайте подрібнені томати та тушкуйте 10 хвилин до загустіння соусу.",
      "Зробіть у соусі 4 заглиблення та вбийте в них яйця.",
      "Накрийте кришкою й готуйте 5–7 хвилин, поки білок не схопиться."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Запечені сирники з ягідним соусом",
    "description": "Ніжні сирники з духовки без зайвого масла, зі свіжим соусом з лохини.",
    "imageUrl": "",
    "mealType": "breakfast",
    "prepTimeMinutes": 35,
    "servings": 3,
    "calories": 270,
    "proteinG": 20,
    "fatG": 9,
    "carbsG": 27,
    "estimatedCostUah": 110,
    "diets": [
      "vegetarian"
    ],
    "allergens": [
      "яйця",
      "лактоза",
      "глютен"
    ],
    "ingredients": [
      {
        "name": "кисломолочний сир",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "яйце",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "манна крупа",
        "quantity": 40,
        "unit": "г"
      },
      {
        "name": "мед",
        "quantity": 15,
        "unit": "г"
      },
      {
        "name": "лохина",
        "quantity": 100,
        "unit": "г"
      }
    ],
    "steps": [
      "Змішайте сир, яйце, манну крупу та половину меду, залиште на 10 хвилин.",
      "Сформуйте невеликі сирники та викладіть на деко з пергаментом.",
      "Запікайте при 180°C 20 хвилин, перевернувши наприкінці.",
      "Розімніть лохину з рештою меду, прогрійте на сковороді 2 хвилини й полийте сирники."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Вівсяні млинці з бананом",
    "description": "Пухкі млинці з вівсяних пластівців і банана — без борошна й додавання цукру.",
    "imageUrl": "",
    "mealType": "breakfast",
    "prepTimeMinutes": 15,
    "servings": 2,
    "calories": 260,
    "proteinG": 11,
    "fatG": 6,
    "carbsG": 40,
    "estimatedCostUah": 40,
    "diets": [
      "vegetarian"
    ],
    "allergens": [
      "яйця",
      "глютен",
      "лактоза"
    ],
    "ingredients": [
      {
        "name": "вівсяні пластівці",
        "quantity": 100,
        "unit": "г"
      },
      {
        "name": "банан",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "яйце",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "молоко",
        "quantity": 100,
        "unit": "мл"
      }
    ],
    "steps": [
      "Збийте в блендері пластівці, банани, яйця та молоко до однорідного тіста.",
      "Дайте тісту постояти 5 хвилин, щоб пластівці набухли.",
      "Смажте невеликі млинці на розігрітій сухій сковороді по 2 хвилини з кожного боку."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Український борщ з куркою",
    "description": "Класичний борщ на курячому філе зі свіжими овочами — ситний, але нежирний.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 70,
    "servings": 4,
    "calories": 265,
    "proteinG": 22,
    "fatG": 9,
    "carbsG": 24,
    "estimatedCostUah": 190,
    "diets": [
      "standard",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "куряче філе",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "буряк",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "капуста",
        "quantity": 250,
        "unit": "г"
      },
      {
        "name": "картопля",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "морква",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "томатна паста",
        "quantity": 30,
        "unit": "г"
      },
      {
        "name": "часник",
        "quantity": 2,
        "unit": "зубчики"
      }
    ],
    "steps": [
      "Відваріть куряче філе в 2 літрах води 20 хвилин, зніміть піну; м’ясо вийміть та наріжте.",
      "Додайте до бульйону картоплю кубиками та варіть 10 хвилин.",
      "Обсмажте цибулю, моркву та тертий буряк із томатною пастою 7 хвилин.",
      "Додайте засмажку та шатковану капусту, варіть ще 15 хвилин, поверніть м’ясо.",
      "Наприкінці додайте часник і дайте борщу настоятися 10 хвилин."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Нут з овочами у томатному соусі",
    "description": "Рослинна страва з високим вмістом білка й клітковини, готується в одній сковороді.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 30,
    "servings": 2,
    "calories": 355,
    "proteinG": 16,
    "fatG": 9,
    "carbsG": 52,
    "estimatedCostUah": 80,
    "diets": [
      "vegetarian",
      "vegan",
      "gluten_free",
      "lactose_free",
      "mediterranean"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "нут консервований",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "томати",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "шпинат",
        "quantity": 80,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "часник",
        "quantity": 2,
        "unit": "зубчики"
      },
      {
        "name": "оливкова олія",
        "quantity": 15,
        "unit": "мл"
      },
      {
        "name": "копчена паприка",
        "quantity": 3,
        "unit": "г"
      }
    ],
    "steps": [
      "Обсмажте цибулю на оливковій олії 4 хвилини, додайте часник і паприку.",
      "Влийте подрібнені томати та тушкуйте 8 хвилин.",
      "Додайте промитий нут і тушкуйте ще 8 хвилин.",
      "Наприкінці вмішайте шпинат до в’янення та приправте сіллю й перцем."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Салат з тунцем, квасолею та яйцем",
    "description": "Ситний холодний обід з високим вмістом білка, який збирається за 15 хвилин.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 15,
    "servings": 2,
    "calories": 325,
    "proteinG": 30,
    "fatG": 14,
    "carbsG": 20,
    "estimatedCostUah": 150,
    "diets": [
      "standard",
      "gluten_free",
      "lactose_free",
      "mediterranean"
    ],
    "allergens": [
      "риба",
      "яйця"
    ],
    "ingredients": [
      {
        "name": "тунець консервований",
        "quantity": 250,
        "unit": "г"
      },
      {
        "name": "червона квасоля",
        "quantity": 200,
        "unit": "г"
      },
      {
        "name": "яйце",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "огірок",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "червона цибуля",
        "quantity": 40,
        "unit": "г"
      },
      {
        "name": "оливкова олія",
        "quantity": 15,
        "unit": "мл"
      },
      {
        "name": "лимон",
        "quantity": 0.5,
        "unit": "шт"
      }
    ],
    "steps": [
      "Відваріть яйця круто, охолодіть і наріжте четвертинками.",
      "Змішайте тунець, промиту квасолю, огірок і тонкі півкільця цибулі.",
      "Заправте оливковою олією та лимонним соком, обережно перемішайте.",
      "Зверху викладіть яйця та подавайте одразу."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Курка, запечена з картоплею та розмарином",
    "description": "Проста домашня вечеря в одній формі: хрустка курка й золотиста картопля.",
    "imageUrl": "",
    "mealType": "dinner",
    "prepTimeMinutes": 55,
    "servings": 3,
    "calories": 415,
    "proteinG": 38,
    "fatG": 14,
    "carbsG": 34,
    "estimatedCostUah": 190,
    "diets": [
      "standard",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "курячі стегна",
        "quantity": 600,
        "unit": "г"
      },
      {
        "name": "картопля",
        "quantity": 600,
        "unit": "г"
      },
      {
        "name": "розмарин",
        "quantity": 5,
        "unit": "г"
      },
      {
        "name": "часник",
        "quantity": 3,
        "unit": "зубчики"
      },
      {
        "name": "оливкова олія",
        "quantity": 20,
        "unit": "мл"
      },
      {
        "name": "паприка",
        "quantity": 4,
        "unit": "г"
      }
    ],
    "steps": [
      "Розігрійте духовку до 200°C. Змішайте оливкову олію, паприку, розмарин, подрібнений часник і сіль.",
      "Обваляйте в маринаді стегна та картоплю, нарізану часточками.",
      "Викладіть у форму в один шар і запікайте 45 хвилин, перевернувши курку на півдорозі."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Тефтелі з індички в томатному соусі",
    "description": "Ніжні тефтелі з фаршу індички, що тушкуються в ароматному соусі з базиліком.",
    "imageUrl": "",
    "mealType": "dinner",
    "prepTimeMinutes": 40,
    "servings": 3,
    "calories": 330,
    "proteinG": 33,
    "fatG": 14,
    "carbsG": 18,
    "estimatedCostUah": 210,
    "diets": [
      "standard",
      "lactose_free"
    ],
    "allergens": [
      "яйця",
      "глютен"
    ],
    "ingredients": [
      {
        "name": "фарш індички",
        "quantity": 500,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "яйце",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "вівсяні пластівці",
        "quantity": 40,
        "unit": "г"
      },
      {
        "name": "томати",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "часник",
        "quantity": 2,
        "unit": "зубчики"
      },
      {
        "name": "базилік",
        "quantity": 5,
        "unit": "г"
      },
      {
        "name": "оливкова олія",
        "quantity": 10,
        "unit": "мл"
      }
    ],
    "steps": [
      "Змішайте фарш, терту цибулю, яйце, пластівці та сіль, сформуйте тефтелі.",
      "Обсмажте тефтелі на оливковій олії 5 хвилин до рум’яної скоринки.",
      "Влийте подрібнені томати з часником, накрийте й тушкуйте 20 хвилин.",
      "Посипте свіжим базиліком і подавайте."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Овочеве рагу з кабачком та баклажаном",
    "description": "Легка рослинна вечеря з сезонних овочів, що тушкуються в томатному соку.",
    "imageUrl": "",
    "mealType": "dinner",
    "prepTimeMinutes": 35,
    "servings": 3,
    "calories": 190,
    "proteinG": 6,
    "fatG": 8,
    "carbsG": 24,
    "estimatedCostUah": 120,
    "diets": [
      "vegetarian",
      "vegan",
      "gluten_free",
      "lactose_free",
      "mediterranean"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "кабачок",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "баклажан",
        "quantity": 250,
        "unit": "г"
      },
      {
        "name": "болгарський перець",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "томати",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "часник",
        "quantity": 2,
        "unit": "зубчики"
      },
      {
        "name": "оливкова олія",
        "quantity": 20,
        "unit": "мл"
      },
      {
        "name": "чебрець",
        "quantity": 3,
        "unit": "г"
      }
    ],
    "steps": [
      "Наріжте овочі однаковими кубиками, баклажан посоліть на 10 хвилин та віджміть.",
      "Обсмажте цибулю та баклажан на оливковій олії 6 хвилин.",
      "Додайте кабачок, перець і часник, смажте ще 5 хвилин.",
      "Влийте подрібнені томати, додайте чебрець і тушкуйте під кришкою 15 хвилин."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Хумус з овочевими паличками",
    "description": "Домашній хумус із нуту та тахіні — ситний перекус із хрусткими овочами.",
    "imageUrl": "",
    "mealType": "snack",
    "prepTimeMinutes": 15,
    "servings": 3,
    "calories": 190,
    "proteinG": 7,
    "fatG": 10,
    "carbsG": 18,
    "estimatedCostUah": 75,
    "diets": [
      "vegetarian",
      "vegan",
      "gluten_free",
      "lactose_free",
      "mediterranean"
    ],
    "allergens": [
      "кунжут"
    ],
    "ingredients": [
      {
        "name": "нут консервований",
        "quantity": 240,
        "unit": "г"
      },
      {
        "name": "тахіні",
        "quantity": 30,
        "unit": "г"
      },
      {
        "name": "лимон",
        "quantity": 0.5,
        "unit": "шт"
      },
      {
        "name": "часник",
        "quantity": 1,
        "unit": "зубчик"
      },
      {
        "name": "оливкова олія",
        "quantity": 15,
        "unit": "мл"
      },
      {
        "name": "морква",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "огірок",
        "quantity": 150,
        "unit": "г"
      }
    ],
    "steps": [
      "Промийте нут, збережіть кілька ложок рідини з банки.",
      "Збийте нут, тахіні, лимонний сік, часник і оливкову олію до кремової текстури, додаючи рідину за потреби.",
      "Наріжте моркву й огірок паличками та подавайте з хумусом."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Яблуко з арахісовою пастою та корицею",
    "description": "Швидкий перекус на 5 хвилин: солодкий фрукт і натуральна арахісова паста.",
    "imageUrl": "",
    "mealType": "snack",
    "prepTimeMinutes": 5,
    "servings": 1,
    "calories": 215,
    "proteinG": 6,
    "fatG": 9,
    "carbsG": 27,
    "estimatedCostUah": 30,
    "diets": [
      "vegetarian",
      "vegan",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [
      "горіхи"
    ],
    "ingredients": [
      {
        "name": "яблуко",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "арахісова паста",
        "quantity": 20,
        "unit": "г"
      },
      {
        "name": "кориця",
        "quantity": 1,
        "unit": "г"
      }
    ],
    "steps": [
      "Наріжте яблуко часточками, видаливши серцевину.",
      "Полийте або намажте арахісовою пастою та посипте корицею."
    ]
  },
];

/** Усі стартові рецепти; вартість порції рахується з інгредієнтів за цінами України 2026 року. */
export const SEED_RECIPES: Omit<Recipe, 'id' | 'createdAt' | 'isPublished'>[] = [
  ...BASE_SEED_RECIPES,
  ...MORE_SEED_RECIPES,
].map((r) => ({ ...r, estimatedCostUah: estimateCostPerServing(r.ingredients, r.servings) }));
