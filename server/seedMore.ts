import type { Recipe } from './types.ts';

type SeedRecipe = Omit<Recipe, 'id' | 'createdAt' | 'isPublished'>;

/** Додаткові рецепти (сніданки, обіди, вечері, перекуси, десерти). Вартість порції обчислюється з інгредієнтів у seedData.ts. */
export const MORE_SEED_RECIPES: SeedRecipe[] = [
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Сирна запіканка з родзинками",
    "description": "Ніжна запіканка з кисломолочного сиру без борошна — класика українського сніданку.",
    "imageUrl": "",
    "mealType": "breakfast",
    "prepTimeMinutes": 50,
    "servings": 4,
    "calories": 270,
    "proteinG": 22,
    "fatG": 8,
    "carbsG": 28,
    "estimatedCostUah": 0,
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
        "quantity": 500,
        "unit": "г"
      },
      {
        "name": "яйце",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "манна крупа",
        "quantity": 50,
        "unit": "г"
      },
      {
        "name": "родзинки",
        "quantity": 40,
        "unit": "г"
      },
      {
        "name": "мед",
        "quantity": 20,
        "unit": "г"
      }
    ],
    "steps": [
      "Розігрійте духовку до 180°C. Родзинки залийте окропом на 5 хвилин.",
      "Змішайте сир, яйця, манку, мед і відцідені родзинки до однорідності.",
      "Викладіть масу у форму, змащену олією, і випікайте 35–40 хвилин до золотистої скоринки.",
      "Дайте запіканці трохи охолонути та наріжте порціями."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Вівсянка на молоці з яблуком та корицею",
    "description": "Тепла каша з карамелізованим яблуком і корицею — ситний сніданок за 12 хвилин.",
    "imageUrl": "",
    "mealType": "breakfast",
    "prepTimeMinutes": 12,
    "servings": 2,
    "calories": 285,
    "proteinG": 10,
    "fatG": 6,
    "carbsG": 48,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian"
    ],
    "allergens": [
      "лактоза",
      "глютен"
    ],
    "ingredients": [
      {
        "name": "вівсяні пластівці",
        "quantity": 80,
        "unit": "г"
      },
      {
        "name": "молоко",
        "quantity": 300,
        "unit": "мл"
      },
      {
        "name": "яблуко",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "кориця",
        "quantity": 2,
        "unit": "г"
      },
      {
        "name": "мед",
        "quantity": 10,
        "unit": "г"
      }
    ],
    "steps": [
      "Доведіть молоко до кипіння, всипте пластівці та варіть 5–7 хвилин, помішуючи.",
      "Яблуко наріжте кубиками й коротко обсмажте на сухій сковороді з корицею.",
      "Викладіть яблуко на кашу та полийте медом."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Яєчня з помідорами та зеленню",
    "description": "Швидкий білковий сніданок із соковитими томатами та свіжою зеленню.",
    "imageUrl": "",
    "mealType": "breakfast",
    "prepTimeMinutes": 10,
    "servings": 2,
    "calories": 200,
    "proteinG": 15,
    "fatG": 13,
    "carbsG": 6,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "gluten_free",
      "lactose_free"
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
        "quantity": 200,
        "unit": "г"
      },
      {
        "name": "кріп",
        "quantity": 10,
        "unit": "г"
      },
      {
        "name": "оливкова олія",
        "quantity": 10,
        "unit": "мл"
      }
    ],
    "steps": [
      "Розігрійте оливкову олію й обсмажте нарізані томати 2–3 хвилини.",
      "Вбийте яйця, приправте сіллю та перцем і готуйте під кришкою 3–4 хвилини.",
      "Посипте дрібно нарізаним кропом і подавайте гарячою."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Бутерброд з авокадо та лососем",
    "description": "Тост із кремовим авокадо та слабосоленим лососем — легкий і поживний сніданок.",
    "imageUrl": "",
    "mealType": "breakfast",
    "prepTimeMinutes": 10,
    "servings": 2,
    "calories": 315,
    "proteinG": 19,
    "fatG": 15,
    "carbsG": 26,
    "estimatedCostUah": 0,
    "diets": [
      "standard",
      "lactose_free"
    ],
    "allergens": [
      "риба",
      "глютен"
    ],
    "ingredients": [
      {
        "name": "цільнозерновий хліб",
        "quantity": 4,
        "unit": "шт"
      },
      {
        "name": "авокадо",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "лосось слабосолоний",
        "quantity": 100,
        "unit": "г"
      },
      {
        "name": "лимон",
        "quantity": 0.5,
        "unit": "шт"
      },
      {
        "name": "кріп",
        "quantity": 5,
        "unit": "г"
      }
    ],
    "steps": [
      "Підсмажте скибки хліба в тостері або на сухій сковороді.",
      "Розімніть авокадо виделкою з лимонним соком, сіллю та перцем.",
      "Намажте пасту на тости, зверху викладіть шматочки лосося та кріп."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Оладки з кабачка",
    "description": "Пухкі овочеві оладки на сніданок — гарний спосіб використати сезонний кабачок.",
    "imageUrl": "",
    "mealType": "breakfast",
    "prepTimeMinutes": 30,
    "servings": 3,
    "calories": 225,
    "proteinG": 12,
    "fatG": 9,
    "carbsG": 24,
    "estimatedCostUah": 0,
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
        "name": "кабачок",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "яйце",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "борошно",
        "quantity": 60,
        "unit": "г"
      },
      {
        "name": "сир",
        "quantity": 50,
        "unit": "г"
      },
      {
        "name": "часник",
        "quantity": 1,
        "unit": "зубчик"
      }
    ],
    "steps": [
      "Натріть кабачок, посоліть і віджміть зайву рідину.",
      "Додайте яйця, борошно, тертий сир і часник, ретельно змішайте.",
      "Смажте оладки на розігрітій сковороді по 3 хвилини з кожного боку."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Гречка з грибами та цибулею",
    "description": "Розсипчаста гречка з печерицями та золотистою цибулею — пісний і ситний обід.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 30,
    "servings": 3,
    "calories": 325,
    "proteinG": 11,
    "fatG": 8,
    "carbsG": 52,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "vegan",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "гречка",
        "quantity": 200,
        "unit": "г"
      },
      {
        "name": "печериці",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "оливкова олія",
        "quantity": 20,
        "unit": "мл"
      }
    ],
    "steps": [
      "Промийте гречку й залийте водою у пропорції 1:2, варіть 15 хвилин під кришкою.",
      "Цибулю обсмажте до прозорості, додайте нарізані гриби та смажте 8–10 хвилин.",
      "Змішайте гречку з грибами, посоліть і дайте постояти 5 хвилин."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Крем-суп з гарбуза",
    "description": "Оксамитовий суп-пюре з гарбуза та моркви з кокосовим молоком.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 35,
    "servings": 3,
    "calories": 180,
    "proteinG": 5,
    "fatG": 8,
    "carbsG": 22,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "vegan",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "гарбуз",
        "quantity": 600,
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
        "name": "кокосове молоко",
        "quantity": 100,
        "unit": "мл"
      },
      {
        "name": "часник",
        "quantity": 1,
        "unit": "зубчик"
      }
    ],
    "steps": [
      "Наріжте гарбуз, моркву й цибулю кубиками та обсмажте 5 хвилин.",
      "Залийте водою до рівня овочів і варіть 20 хвилин до м’якості.",
      "Додайте кокосове молоко та часник, збийте блендером до пюре.",
      "Приправте сіллю та перцем і подавайте гарячим."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Суп-пюре з броколі та сиром",
    "description": "Ніжний вершковий суп із броколі — швидкий, ситний і дуже ароматний.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 30,
    "servings": 3,
    "calories": 210,
    "proteinG": 12,
    "fatG": 11,
    "carbsG": 16,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "gluten_free"
    ],
    "allergens": [
      "лактоза"
    ],
    "ingredients": [
      {
        "name": "броколі",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "картопля",
        "quantity": 200,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "вершки",
        "quantity": 100,
        "unit": "мл"
      },
      {
        "name": "сир",
        "quantity": 50,
        "unit": "г"
      }
    ],
    "steps": [
      "Відваріть картоплю з цибулею 10 хвилин, додайте суцвіття броколі та варіть ще 7 хвилин.",
      "Збийте суп блендером, влийте вершки та додайте тертий сир.",
      "Прогрійте 2 хвилини, не доводячи до кипіння, і подавайте."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Плов з куркою",
    "description": "Розсипчастий плов із курячого філе, моркви та спецій — класичний обід для всієї родини.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 60,
    "servings": 4,
    "calories": 400,
    "proteinG": 26,
    "fatG": 10,
    "carbsG": 52,
    "estimatedCostUah": 0,
    "diets": [
      "standard",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "рис",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "куряче філе",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "морква",
        "quantity": 200,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "часник",
        "quantity": 4,
        "unit": "зубчики"
      },
      {
        "name": "олія",
        "quantity": 30,
        "unit": "мл"
      }
    ],
    "steps": [
      "Обсмажте нарізану цибулю та моркву на олії 8 хвилин, додайте шматочки курки.",
      "Додайте промитий рис, часник і сіль, залийте водою на 1,5 см вище крупи.",
      "Варіть під кришкою на малому вогні 25 хвилин, не перемішуючи.",
      "Дайте плову постояти 10 хвилин і обережно перемішайте."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Паста з томатами та базиліком",
    "description": "Проста італійська паста з томатним соусом, часником і свіжим базиліком.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 25,
    "servings": 2,
    "calories": 450,
    "proteinG": 16,
    "fatG": 12,
    "carbsG": 70,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian"
    ],
    "allergens": [
      "глютен",
      "лактоза"
    ],
    "ingredients": [
      {
        "name": "спагеті",
        "quantity": 160,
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
        "quantity": 15,
        "unit": "мл"
      },
      {
        "name": "пармезан",
        "quantity": 20,
        "unit": "г"
      }
    ],
    "steps": [
      "Відваріть спагеті до стану al dente за інструкцією на пакуванні.",
      "Обсмажте часник на оливковій олії, додайте подрібнені томати та тушкуйте 10 хвилин.",
      "Змішайте пасту із соусом, додайте базилік і посипте пармезаном."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Боул з кіноа, нутом та овочами",
    "description": "Збалансований рослинний боул із високим вмістом білка та клітковини.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 30,
    "servings": 2,
    "calories": 435,
    "proteinG": 17,
    "fatG": 15,
    "carbsG": 58,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "vegan",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "кіноа",
        "quantity": 100,
        "unit": "г"
      },
      {
        "name": "нут консервований",
        "quantity": 200,
        "unit": "г"
      },
      {
        "name": "огірок",
        "quantity": 100,
        "unit": "г"
      },
      {
        "name": "томати",
        "quantity": 100,
        "unit": "г"
      },
      {
        "name": "авокадо",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "лимон",
        "quantity": 0.5,
        "unit": "шт"
      },
      {
        "name": "оливкова олія",
        "quantity": 10,
        "unit": "мл"
      }
    ],
    "steps": [
      "Відваріть кіноа 15 хвилин у подвійній кількості води та охолодіть.",
      "Нарізайте огірок, томати й авокадо кубиками, нут промийте.",
      "Викладіть усе в боули та заправте лимонним соком з оливковою олією."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Салат Цезар з куркою",
    "description": "Легка версія класичного салату: куряче філе, хрусткі грінки та йогуртова заправка.",
    "imageUrl": "",
    "mealType": "lunch",
    "prepTimeMinutes": 25,
    "servings": 2,
    "calories": 370,
    "proteinG": 34,
    "fatG": 16,
    "carbsG": 22,
    "estimatedCostUah": 0,
    "diets": [
      "standard"
    ],
    "allergens": [
      "глютен",
      "лактоза"
    ],
    "ingredients": [
      {
        "name": "куряче філе",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "салат романо",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "пармезан",
        "quantity": 30,
        "unit": "г"
      },
      {
        "name": "грінки",
        "quantity": 40,
        "unit": "г"
      },
      {
        "name": "грецький йогурт",
        "quantity": 60,
        "unit": "г"
      },
      {
        "name": "часник",
        "quantity": 1,
        "unit": "зубчик"
      },
      {
        "name": "лимон",
        "quantity": 0.5,
        "unit": "шт"
      }
    ],
    "steps": [
      "Куряче філе приправте та обсмажте по 5 хвилин з кожного боку, наріжте скибочками.",
      "Змішайте йогурт, лимонний сік, подрібнений часник і сіль — це заправка.",
      "Порвіть листя салату, додайте курку, грінки та стружку пармезану, полийте заправкою."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Запечений хек з овочами",
    "description": "Нежирна риба, запечена на подушці з кабачка, томатів і цибулі.",
    "imageUrl": "",
    "mealType": "dinner",
    "prepTimeMinutes": 40,
    "servings": 2,
    "calories": 255,
    "proteinG": 32,
    "fatG": 9,
    "carbsG": 12,
    "estimatedCostUah": 0,
    "diets": [
      "standard",
      "gluten_free",
      "lactose_free",
      "mediterranean"
    ],
    "allergens": [
      "риба"
    ],
    "ingredients": [
      {
        "name": "хек",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "кабачок",
        "quantity": 200,
        "unit": "г"
      },
      {
        "name": "томати",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "лимон",
        "quantity": 0.5,
        "unit": "шт"
      },
      {
        "name": "оливкова олія",
        "quantity": 15,
        "unit": "мл"
      }
    ],
    "steps": [
      "Розігрійте духовку до 190°C. Овочі наріжте кружальцями й викладіть у форму.",
      "Філе хека посоліть, збризніть лимонним соком і покладіть зверху.",
      "Полийте оливковою олією та запікайте 25 хвилин."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Парові курячі котлети",
    "description": "Дієтичні котлети з курячого філе та вівсянки, приготовані на пару.",
    "imageUrl": "",
    "mealType": "dinner",
    "prepTimeMinutes": 35,
    "servings": 3,
    "calories": 220,
    "proteinG": 31,
    "fatG": 6,
    "carbsG": 10,
    "estimatedCostUah": 0,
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
        "name": "куряче філе",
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
        "quantity": 30,
        "unit": "г"
      }
    ],
    "steps": [
      "Подрібніть куряче філе з цибулею в блендері або м’ясорубці.",
      "Додайте яйце, пластівці, сіль і перець, добре вимішайте та сформуйте котлети.",
      "Готуйте на пару 20 хвилин."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Печеня з індички з овочами",
    "description": "Ніжне м’ясо індички, запечене в рукаві з картоплею та морквою.",
    "imageUrl": "",
    "mealType": "dinner",
    "prepTimeMinutes": 60,
    "servings": 3,
    "calories": 355,
    "proteinG": 36,
    "fatG": 9,
    "carbsG": 32,
    "estimatedCostUah": 0,
    "diets": [
      "standard",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "філе індички",
        "quantity": 500,
        "unit": "г"
      },
      {
        "name": "картопля",
        "quantity": 400,
        "unit": "г"
      },
      {
        "name": "морква",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "чебрець",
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
      "Наріжте індичку й овочі великими шматками, змішайте з оливковою олією, сіллю та чебрецем.",
      "Викладіть у рукав для запікання та надійте кінці.",
      "Запікайте при 190°C 50 хвилин до м’якості м’яса."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Баклажани, фаршировані індичкою",
    "description": "Половинки баклажана з начинкою з фаршу індички, томатів і сиру.",
    "imageUrl": "",
    "mealType": "dinner",
    "prepTimeMinutes": 50,
    "servings": 2,
    "calories": 325,
    "proteinG": 30,
    "fatG": 15,
    "carbsG": 18,
    "estimatedCostUah": 0,
    "diets": [
      "standard",
      "gluten_free"
    ],
    "allergens": [
      "лактоза"
    ],
    "ingredients": [
      {
        "name": "баклажан",
        "quantity": 500,
        "unit": "г"
      },
      {
        "name": "фарш індички",
        "quantity": 250,
        "unit": "г"
      },
      {
        "name": "томати",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "цибуля",
        "quantity": 1,
        "unit": "шт"
      },
      {
        "name": "сир",
        "quantity": 40,
        "unit": "г"
      }
    ],
    "steps": [
      "Розріжте баклажани навпіл, видаліть серцевину та злегка запечіть 10 хвилин.",
      "Обсмажте цибулю з фаршем і томатами 10 хвилин.",
      "Наповніть баклажани начинкою, посипте сиром і запікайте ще 20 хвилин."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Лосось з броколі та лимоном",
    "description": "Швидка вечеря за 25 хвилин: запечений лосось із броколі та часником.",
    "imageUrl": "",
    "mealType": "dinner",
    "prepTimeMinutes": 25,
    "servings": 2,
    "calories": 365,
    "proteinG": 34,
    "fatG": 21,
    "carbsG": 10,
    "estimatedCostUah": 0,
    "diets": [
      "standard",
      "gluten_free",
      "lactose_free",
      "mediterranean"
    ],
    "allergens": [
      "риба"
    ],
    "ingredients": [
      {
        "name": "лосось",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "броколі",
        "quantity": 250,
        "unit": "г"
      },
      {
        "name": "лимон",
        "quantity": 0.5,
        "unit": "шт"
      },
      {
        "name": "оливкова олія",
        "quantity": 10,
        "unit": "мл"
      },
      {
        "name": "часник",
        "quantity": 2,
        "unit": "зубчики"
      }
    ],
    "steps": [
      "Розігрійте духовку до 200°C. Броколі розберіть на суцвіття.",
      "Змішайте броколі з оливковою олією та часником, викладіть на деко з лососем.",
      "Збризніть лосось лимонним соком і запікайте 15 хвилин."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Тушкована капуста з індичкою",
    "description": "Ситна домашня вечеря: капуста, тушкована з індичкою, морквою та томатною пастою.",
    "imageUrl": "",
    "mealType": "dinner",
    "prepTimeMinutes": 45,
    "servings": 3,
    "calories": 270,
    "proteinG": 29,
    "fatG": 8,
    "carbsG": 20,
    "estimatedCostUah": 0,
    "diets": [
      "standard",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "капуста",
        "quantity": 600,
        "unit": "г"
      },
      {
        "name": "філе індички",
        "quantity": 350,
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
        "quantity": 20,
        "unit": "г"
      }
    ],
    "steps": [
      "Індичку наріжте кубиками й обсмажте з цибулею та морквою 8 хвилин.",
      "Додайте шатковану капусту та томатну пасту, влийте півсклянки води.",
      "Тушкуйте під кришкою 30 хвилин, періодично перемішуючи."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Йогурт з горіхами та медом",
    "description": "Простий перекус із грецького йогурту, хрумких волоських горіхів і краплі меду.",
    "imageUrl": "",
    "mealType": "snack",
    "prepTimeMinutes": 3,
    "servings": 1,
    "calories": 230,
    "proteinG": 15,
    "fatG": 12,
    "carbsG": 16,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "gluten_free"
    ],
    "allergens": [
      "лактоза",
      "горіхи"
    ],
    "ingredients": [
      {
        "name": "грецький йогурт",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "волоські горіхи",
        "quantity": 15,
        "unit": "г"
      },
      {
        "name": "мед",
        "quantity": 10,
        "unit": "г"
      }
    ],
    "steps": [
      "Викладіть йогурт у піалу.",
      "Зверху додайте подрібнені горіхи та полийте медом."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Сирна паста з зеленню на хлібцях",
    "description": "Легка закуска з кисломолочного сиру, огірка та кропу на хрустких хлібцях.",
    "imageUrl": "",
    "mealType": "snack",
    "prepTimeMinutes": 5,
    "servings": 2,
    "calories": 160,
    "proteinG": 13,
    "fatG": 4,
    "carbsG": 18,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian"
    ],
    "allergens": [
      "лактоза",
      "глютен"
    ],
    "ingredients": [
      {
        "name": "кисломолочний сир",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "кріп",
        "quantity": 10,
        "unit": "г"
      },
      {
        "name": "огірок",
        "quantity": 50,
        "unit": "г"
      },
      {
        "name": "хлібці",
        "quantity": 3,
        "unit": "шт"
      }
    ],
    "steps": [
      "Змішайте сир із подрібненим кропом, сіллю та дрібно нарізаним огірком.",
      "Намажте пасту на хлібці та подавайте одразу."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Яйця з авокадо",
    "description": "Варені яйця з кремовим авокадо — білок і корисні жири в одному перекусі.",
    "imageUrl": "",
    "mealType": "snack",
    "prepTimeMinutes": 10,
    "servings": 1,
    "calories": 245,
    "proteinG": 14,
    "fatG": 18,
    "carbsG": 7,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [
      "яйця"
    ],
    "ingredients": [
      {
        "name": "яйце",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "авокадо",
        "quantity": 0.5,
        "unit": "шт"
      },
      {
        "name": "лимон",
        "quantity": 0.25,
        "unit": "шт"
      }
    ],
    "steps": [
      "Відваріть яйця круто за 9 хвилин і охолодіть у холодній воді.",
      "Авокадо розімніть із лимонним соком, посоліть.",
      "Подавайте яйця, розрізані навпіл, із пастою з авокадо."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Сирне суфле з ягодами",
    "description": "Повітряне суфле з кисломолочного сиру, яке готується в духовці або мікрохвильовці.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 30,
    "servings": 3,
    "calories": 185,
    "proteinG": 19,
    "fatG": 6,
    "carbsG": 14,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "gluten_free"
    ],
    "allergens": [
      "яйця",
      "лактоза"
    ],
    "ingredients": [
      {
        "name": "кисломолочний сир",
        "quantity": 300,
        "unit": "г"
      },
      {
        "name": "яйце",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "мед",
        "quantity": 20,
        "unit": "г"
      },
      {
        "name": "лохина",
        "quantity": 100,
        "unit": "г"
      }
    ],
    "steps": [
      "Протріть сир через сито, змішайте з жовтками та медом.",
      "Білки збийте в стійку піну та обережно вмішайте в сирну масу.",
      "Розкладіть у форми з ягодами та випікайте при 170°C 20 хвилин."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Горіхові енергетичні кульки",
    "description": "Цукерки без цукру з фініків, горіхів і какао — солодкий перекус без випікання.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 15,
    "servings": 6,
    "calories": 195,
    "proteinG": 4,
    "fatG": 10,
    "carbsG": 22,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "vegan",
      "lactose_free"
    ],
    "allergens": [
      "горіхи",
      "глютен"
    ],
    "ingredients": [
      {
        "name": "фініки",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "волоські горіхи",
        "quantity": 80,
        "unit": "г"
      },
      {
        "name": "вівсяні пластівці",
        "quantity": 50,
        "unit": "г"
      },
      {
        "name": "какао-порошок",
        "quantity": 10,
        "unit": "г"
      }
    ],
    "steps": [
      "Подрібніть фініки, горіхи та пластівці в блендері до липкої маси.",
      "Додайте какао та ще раз коротко збийте.",
      "Сформуйте 12 кульок і охолодіть у холодильнику 30 хвилин."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Ягідне желе",
    "description": "Легке желе з малини та лохини на медовому сиропі.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 20,
    "servings": 4,
    "calories": 65,
    "proteinG": 4,
    "fatG": 0,
    "carbsG": 12,
    "estimatedCostUah": 0,
    "diets": [
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "желатин",
        "quantity": 15,
        "unit": "г"
      },
      {
        "name": "лохина",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "малина",
        "quantity": 150,
        "unit": "г"
      },
      {
        "name": "мед",
        "quantity": 20,
        "unit": "г"
      },
      {
        "name": "вода",
        "quantity": 400,
        "unit": "мл"
      }
    ],
    "steps": [
      "Замочіть желатин у холодній воді на 10 хвилин.",
      "Підігрійте воду з медом, розчиніть у ній желатин, не доводячи до кипіння.",
      "Розкладіть ягоди по формах, залийте рідиною та охолодіть 3–4 години."
    ]
  },
  {
    "authorId": null,
    "authorName": "Шеф Reciptizer",
    "title": "Шоколадний мус з авокадо",
    "description": "Густий шоколадний мус без вершків: стиглий авокадо дає кремову текстуру.",
    "imageUrl": "",
    "mealType": "dessert",
    "prepTimeMinutes": 10,
    "servings": 2,
    "calories": 285,
    "proteinG": 5,
    "fatG": 18,
    "carbsG": 26,
    "estimatedCostUah": 0,
    "diets": [
      "vegetarian",
      "gluten_free",
      "lactose_free"
    ],
    "allergens": [],
    "ingredients": [
      {
        "name": "авокадо",
        "quantity": 2,
        "unit": "шт"
      },
      {
        "name": "какао-порошок",
        "quantity": 25,
        "unit": "г"
      },
      {
        "name": "мед",
        "quantity": 30,
        "unit": "г"
      },
      {
        "name": "кокосове молоко",
        "quantity": 50,
        "unit": "мл"
      }
    ],
    "steps": [
      "Розімніть стиглий авокадо та збийте блендером із какао, медом і кокосовим молоком до гладкості.",
      "Розкладіть по креманках і охолодіть щонайменше 30 хвилин."
    ]
  }
];
