

class Question {
    constructor(data) {
        this.type = data.type;
        this.question = data.question;
        this.points = data.points || 1;
        this.data = data;
    }

    // Головний метод рендеру
    render() {
        const container = document.createElement('div');
        container.className = 'question-block';

        const title = document.createElement('h3');
        title.className = 'question-text';
        title.innerHTML = this.question; // Дозволяє HTML теги в тексті питання
        container.appendChild(title);

        const content = this.renderContent();
        container.appendChild(content);

        return container;
    }

    renderContent() { return document.createElement('div'); }
    checkAnswer(container) { return 0; }
}

// 1. Радіокнопки (одна відповідь)
class RadioQuestion extends Question {
    renderContent() {
        const wrapper = document.createElement('div');
        wrapper.className = 'options-container';
        // Перемішування відповідей
        const shuffled = [...this.data.options].sort(() => Math.random() - 0.5);

        shuffled.forEach(opt => {
            const label = document.createElement('label');
            label.className = 'option-label';

            const input = document.createElement('input');
            input.type = 'radio';
            input.name = 'q-radio';
            input.value = opt;

            label.appendChild(input);
            label.appendChild(document.createTextNode(opt));
            wrapper.appendChild(label);
        });
        return wrapper;
    }

    checkAnswer(container) {
        const selected = container.querySelector('input[name="q-radio"]:checked');
        return (selected && selected.value === this.data.correct) ? this.points : 0;
    }
}

// 2. Чекбокси (декілька відповідей)
class CheckboxQuestion extends Question {
    renderContent() {
        const wrapper = document.createElement('div');
        wrapper.className = 'options-container';
        const shuffled = [...this.data.options].sort(() => Math.random() - 0.5);

        shuffled.forEach(opt => {
            const label = document.createElement('label');
            label.className = 'option-label';

            const input = document.createElement('input');
            input.type = 'checkbox';
            input.name = 'q-check';
            input.value = opt;

            label.appendChild(input);
            label.appendChild(document.createTextNode(opt));
            wrapper.appendChild(label);
        });
        return wrapper;
    }

    checkAnswer(container) {
        const checked = Array.from(container.querySelectorAll('input[name="q-check"]:checked')).map(i => i.value);
        const correct = this.data.correct;
        // Перевіряємо: кількість співпадає І всі вибрані є у правильних
        const isCorrect = checked.length === correct.length && checked.every(v => correct.includes(v));
        return isCorrect ? this.points : 0;
    }
}

// 3. Випадаючий список (Select)
class SelectQuestion extends Question {
    renderContent() {
        const select = document.createElement('select');
        const defOption = document.createElement('option');
        defOption.text = "Оберіть варіант...";
        defOption.value = "";
        defOption.disabled = true;
        defOption.selected = true;
        select.appendChild(defOption);

        const shuffled = [...this.data.options].sort(() => Math.random() - 0.5);
        shuffled.forEach(opt => {
            const el = document.createElement('option');
            el.value = opt;
            el.text = opt;
            select.appendChild(el);
        });
        return select;
    }

    checkAnswer(container) {
        const val = container.querySelector('select').value;
        return val === this.data.correct ? this.points : 0;
    }
}

// 4. Текстове поле / Заповнення пропусків
class TextQuestion extends Question {
    renderContent() {
        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = 'Введіть відповідь...';
        return input;
    }

    checkAnswer(container) {
        const val = container.querySelector('input').value.trim();
        // Нормалізація: видалення пробілів для порівняння коду
        const normalizedVal = val.replace(/\s+/g, '').toLowerCase();
        const normalizedCorrect = this.data.correct.replace(/\s+/g, '').toLowerCase();
        return normalizedVal === normalizedCorrect ? this.points : 0;
    }
}

// 5. Drag & Drop (Відповідність)
class DragDropQuestion extends Question {
    renderContent() {
        const wrapper = document.createElement('div');

        // Зона елементів для перетягування (Відповіді)
        const dragSource = document.createElement('div');
        dragSource.className = 'draggable-container';

        // Зона цілей (Питання/Терміни)
        const dropTarget = document.createElement('div');
        dropTarget.className = 'dropzone-container';

        const pairs = [...this.data.pairs];
        // Перемішуємо визначення
        const definitions = pairs.map(p => p.def).sort(() => Math.random() - 0.5);
        // Перемішуємо терміни
        const terms = pairs.map(p => p.term).sort(() => Math.random() - 0.5);

        // Створення draggable елементів
        definitions.forEach((def, i) => {
            const item = document.createElement('div');
            item.className = 'draggable-item';
            item.draggable = true;
            item.textContent = def;
            item.id = `drag-${i}`;

            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', def);
            });
            dragSource.appendChild(item);
        });

        // Створення зон drop
        terms.forEach(term => {
            const row = document.createElement('div');
            row.className = 'dropzone-row';

            const label = document.createElement('span');
            label.textContent = term;
            label.style.fontWeight = 'bold';

            const zone = document.createElement('div');
            zone.className = 'dropzone-area';
            zone.dataset.term = term;

            // Події Drag & Drop API
            zone.addEventListener('dragover', (e) => {
                e.preventDefault();
                zone.classList.add('drag-over');
            });
            zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
            zone.addEventListener('drop', (e) => {
                e.preventDefault();
                zone.classList.remove('drag-over');
                const data = e.dataTransfer.getData('text/plain');
                zone.textContent = data;
                zone.dataset.val = data;
            });

            row.appendChild(label);
            row.appendChild(zone);
            dropTarget.appendChild(row);
        });

        wrapper.appendChild(document.createTextNode('Перетягніть опис до відповідного оператора:'));
        wrapper.appendChild(dragSource);
        wrapper.appendChild(dropTarget);
        return wrapper;
    }

    checkAnswer(container) {
        const zones = container.querySelectorAll('.dropzone-area');
        let correctCount = 0;
        zones.forEach(z => {
            const term = z.dataset.term;
            const val = z.dataset.val;
            // Знаходимо правильну пару
            const pair = this.data.pairs.find(p => p.term === term);
            if (pair && pair.def === val) correctCount++;
        });
        // Нараховуємо бали, якщо ВСЕ вірно (або пропорційно)
        return correctCount === this.data.pairs.length ? this.points : 0;
    }
}

// 6. Debugging (Виправлення коду)
class DebugQuestion extends TextQuestion {
    renderContent() {
        const wrapper = document.createElement('div');
        const pre = document.createElement('pre');
        pre.textContent = this.data.code;
        wrapper.appendChild(pre);

        const input = document.createElement('textarea');
        input.rows = 3;
        input.placeholder = "Напишіть виправлений код тут...";
        wrapper.appendChild(input);
        return wrapper;
    }

    checkAnswer(container) {
        const val = container.querySelector('textarea').value.trim();
        // Порівнюємо без пробілів
        const normVal = val.replace(/\s+/g, '').toLowerCase();
        const normCorr = this.data.correct.replace(/\s+/g, '').toLowerCase();
        return normVal.includes(normCorr) ? this.points : 0;
    }
}

// === БАНК ПИТАНЬ (ВАРІАНТ 2: УМОВИ ТА ЦИКЛИ) ===


const questionBank = {
    easy: [
        { type: 'radio', question: 'Який оператор використовується для "суворого" порівняння?', options: ['==', '=', '===', '!='], correct: '===', points: 1 },
        { type: 'radio', question: 'Який цикл виконується хоча б один раз?', options: ['for', 'while', 'do...while', 'foreach'], correct: 'do...while', points: 1 },
        { type: 'text', question: 'Напишіть ключове слово для оголошення умови.', correct: 'if', points: 1 },
        { type: 'select', question: 'Що повертає вираз `5 > 3`?', options: ['5', '3', 'true', 'false'], correct: 'true', points: 1 },
        { type: 'checkbox', question: 'Виберіть Falsy значення в JS:', options: ['0', '"0"', 'null', 'undefined', '{}', '""'], correct: ['0', 'null', 'undefined', '""'], points: 2 },
        { type: 'text', question: 'Як записати "І" (логічне множення) в JS?', correct: '&&', points: 1 },
        { type: 'text', question: 'Як записати "АБО" (логічне додавання) в JS?', correct: '||', points: 1 },
        { type: 'dragdrop', question: 'Співставте оператори:', points: 3, pairs: [{term: '>', def: 'Більше'}, {term: '<', def: 'Менше'}, {term: '>=', def: 'Більше або рівно'}] },
        { type: 'radio', question: 'Скільки разів виконається `for(let i=0; i<5; i++)`?', options: ['4', '5', '6', '0'], correct: '5', points: 1 },
        { type: 'radio', question: 'Який оператор використовується для заперечення?', options: ['!', '!=', 'not', '~'], correct: '!', points: 1 },
        { type: 'text', question: 'Допишіть код циклу: `for (let i = 0; i < 10; ___)`', correct: 'i++', points: 1 },
        { type: 'select', question: 'Конструкція `if...else` може бути замінена на:', options: ['Ternary operator', 'Loop', 'Object', 'Array'], correct: 'Ternary operator', points: 1 },
        { type: 'debug', question: 'Виправте помилку (присвоєння в умові):', code: 'if (x = 10) { ... }', correct: 'if(x==10)', points: 2 },
        { type: 'checkbox', question: 'Які ключові слова використовуються в циклах?', options: ['break', 'stop', 'continue', 'pass'], correct: ['break', 'continue'], points: 1 },
        { type: 'radio', question: 'Результат `true && false`?', options: ['true', 'false', 'undefined', 'null'], correct: 'false', points: 1 }
    ],
    medium: [
        { type: 'select', question: 'Який оператор використовується в `switch` для порівняння?', options: ['==', '===', '=', 'Like'], correct: '===', points: 1 },
        { type: 'checkbox', question: 'Які типи даних перетворюються на `false` у логічному контексті?', options: ['NaN', '-1', 'false', 'BigInt(0)', '" "'], correct: ['NaN', 'false', 'BigInt(0)'], points: 2 },
        { type: 'debug', question: 'Виправте нескінченний цикл:', code: 'let i=0; while(i<5) { console.log(i); }', correct: 'i++', points: 3 },
        { type: 'text', question: 'Напишіть тернарний оператор: якщо x > 10 то "A", інакше "B"', correct: 'x>10?"A":"B"', points: 2 },
        { type: 'radio', question: 'Що робить `continue`?', options: ['Зупиняє цикл', 'Переходить до наступної ітерації', 'Виходить з функції', 'Нічого'], correct: 'Переходить до наступної ітерації', points: 1 },
        { type: 'radio', question: 'Що робить `break`?', options: ['Переходить до наступної ітерації', 'Повністю припиняє виконання циклу', 'Видаляє змінну', 'Пауза'], correct: 'Повністю припиняє виконання циклу', points: 1 },
        { type: 'dragdrop', question: 'Типи циклів:', points: 3, pairs: [{term: 'for', def: 'Лічильник'}, {term: 'while', def: 'Поки умова істинна'}, {term: 'do..while', def: 'Пост-умова'}] },
        { type: 'text', question: 'Що виведе `console.log(1 || 2)`?', correct: '1', points: 2 },
        { type: 'text', question: 'Що виведе `console.log(1 && 2)`?', correct: '2', points: 2 },
        { type: 'radio', question: 'Чи можна використовувати `break` у `if` без циклу/switch?', options: ['Так', 'Ні', 'Тільки в суворому режимі'], correct: 'Ні', points: 1 },
        { type: 'checkbox', question: 'Виберіть валідні способи запису циклу:', options: ['for(;;)', 'while(true)', 'loop(5)', 'repeat(5)'], correct: ['for(;;)', 'while(true)'], points: 2 },
        { type: 'select', question: 'Яка частина `for (1; 2; 3)` відповідає за зміну лічильника?', options: ['1', '2', '3'], correct: '3', points: 1 },
        { type: 'text', question: 'Введіть результат: `null ?? "default"`', correct: '"default"', points: 2 },
        { type: 'debug', question: 'Додайте пропущений кейс:', code: 'switch(x) { case 1: ...; break; ... : console.log("Other"); }', correct: 'default', points: 2 },
        { type: 'radio', question: 'Який пріоритет вище: `&&` чи `||`?', options: ['&&', '||', 'Однакові'], correct: '&&', points: 1 }
    ],
    hard: [
        { type: 'text', question: 'Як вийти з вкладеного циклу на рівень вище?', correct: 'label', points: 3 },
        { type: 'radio', question: 'Що виведе: `for(let i=0; i<3; i++) setTimeout(()=>console.log(i))`?', options: ['0, 1, 2', '3, 3, 3', 'undefined', 'Помилка'], correct: '0, 1, 2', points: 3 },
        { type: 'radio', question: 'Що виведе: `for(var i=0; i<3; i++) setTimeout(()=>console.log(i))`?', options: ['0, 1, 2', '3, 3, 3', 'undefined'], correct: '3, 3, 3', points: 3 },
        { type: 'checkbox', question: 'Які значення `switch` порівнює строго (===)?', options: ['Тільки числа', 'Будь-які типи', 'Приводить типи', 'Не працює з об\'єктами'], correct: ['Будь-які типи'], points: 2 },
        { type: 'debug', question: 'Виправте логіку перевірки діапазону (10 < x < 20):', code: 'if (10 < x < 20)', correct: 'x>10&&x<20', points: 3 },
        { type: 'select', question: 'Який цикл найкраще підходить для перебору властивостей об\'єкта?', options: ['for', 'for..of', 'for..in', 'while'], correct: 'for..in', points: 2 },
        { type: 'select', question: 'Який цикл найкраще підходить для перебору масивів (ES6)?', options: ['for..in', 'for..of', 'do..while'], correct: 'for..of', points: 2 },
        { type: 'text', question: 'Що поверне `!!undefined`?', correct: 'false', points: 1 },
        { type: 'dragdrop', question: 'Складні оператори:', points: 4, pairs: [{term: '??', def: 'Nullish coalescing'}, {term: '?.', def: 'Optional chaining'}, {term: '?!', def: 'Не існує'}] },
        { type: 'text', question: 'Результат `false || 0 || 5`?', correct: '5', points: 2 },
        { type: 'checkbox', question: 'Коли спрацює `else` у циклі `for` (Python style - підступ)?', options: ['Коли цикл завершився нормально', 'Коли був break', 'В JS немає else у for'], correct: ['В JS немає else у for'], points: 3 },
        { type: 'radio', question: 'Чи є різниця між `while(i)` та `while(i != 0)` для чисел?', options: ['Так, для NaN', 'Ні', 'Так, для від\'ємних'], correct: 'Так, для NaN', points: 3 },
        { type: 'text', question: 'Напишіть цикл, що не виконається жодного разу.', correct: 'while(false){}', points: 2 },
        { type: 'debug', question: 'Зробіть, щоб switch працював правильно:', code: 'switch(val) { case 1: act1(); case 2: act2(); }', correct: 'break', points: 2 },
        { type: 'radio', question: 'Що буде результатом `[] == ![]`?', options: ['true', 'false', 'error'], correct: 'true', points: 3 }
    ]
};

// === ГОЛОВНИЙ КЛАС ДОДАТКУ ===

class QuizApp {
    constructor() {
        this.user = {};
        this.currentQuestions = [];
        this.currentIndex = 0;
        this.score = 0;
        this.currentLevel = '';

        // DOM Елементи
        this.els = {
            authSection: document.getElementById('auth-section'),
            levelSection: document.getElementById('level-section'),
            quizSection: document.getElementById('quiz-section'),
            resultSection: document.getElementById('result-section'),
            authForm: document.getElementById('auth-form'),
            headerInfo: document.getElementById('header-student-info'),
            userDisplay: document.getElementById('user-display'),
            questionContainer: document.getElementById('question-container'),
            nextBtn: document.getElementById('next-btn'),
            qNum: document.getElementById('current-question-num'),
            currScore: document.getElementById('current-score'),
            finalScore: document.getElementById('final-score-val'),
            finalStudent: document.getElementById('final-student'),
            resultMsg: document.getElementById('result-message'),
            historyList: document.getElementById('history-list')
        };

        this.initEvents();
        this.loadHistory();
    }

    initEvents() {
        // 1. Обробка форми реєстрації
        this.els.authForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('username');
            const groupInput = document.getElementById('group');

            // Додаткова JS валідація (хоча HTML pattern працює)
            if (!groupInput.checkValidity() || !nameInput.checkValidity()) {
                alert("Будь ласка, перевірте правильність введених даних.");
                return;
            }

            this.user = {
                name: nameInput.value,
                group: groupInput.value.toUpperCase()
            };

            // Оновлення хедера та перехід
            this.els.headerInfo.textContent = `Група ${this.user.group}, ${this.user.name}`;
            this.els.userDisplay.textContent = this.user.name;

            this.switchSection('level-section');
        });

        // 2. Вибір рівня
        document.querySelectorAll('.level-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const level = btn.dataset.level;
                this.startQuiz(level);
            });
        });

        // 3. Навігація тесту
        this.els.nextBtn.addEventListener('click', () => this.nextQuestion());

        // 4. Кнопки результатів
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.startQuiz(this.currentLevel); // Рестарт того ж рівня
        });

        document.getElementById('to-menu-btn').addEventListener('click', () => {
            this.switchSection('level-section');
            this.loadHistory();
        });

        document.getElementById('clear-history-btn').addEventListener('click', () => {
            localStorage.removeItem('jsQuizHistory_v2');
            this.loadHistory();
        });
    }

    switchSection(sectionId) {
        ['auth-section', 'level-section', 'quiz-section', 'result-section'].forEach(id => {
            document.getElementById(id).classList.add('hidden');
        });
        document.getElementById(sectionId).classList.remove('hidden');
    }

    startQuiz(level) {
        this.currentLevel = level;
        this.score = 0;
        this.currentIndex = 0;

        // Вибірка 10 випадкових питань з банку
        const allQuestions = questionBank[level];
        const shuffled = [...allQuestions].sort(() => Math.random() - 0.5).slice(0, 10);

        // Фабрика питань (створення об'єктів класів)
        this.currentQuestions = shuffled.map(qData => {
            switch(qData.type) {
                case 'radio': return new RadioQuestion(qData);
                case 'checkbox': return new CheckboxQuestion(qData);
                case 'select': return new SelectQuestion(qData);
                case 'dragdrop': return new DragDropQuestion(qData);
                case 'debug': return new DebugQuestion(qData);
                default: return new TextQuestion(qData); // fillblank теж тут
            }
        });

        this.switchSection('quiz-section');
        this.renderCurrentQuestion();
    }

    renderCurrentQuestion() {
        const qObj = this.currentQuestions[this.currentIndex];

        this.els.qNum.textContent = this.currentIndex + 1;
        this.els.currScore.textContent = this.score;
        this.els.questionContainer.innerHTML = '';

        const qElement = qObj.render();
        this.els.questionContainer.appendChild(qElement);
    }

    nextQuestion() {
        const qObj = this.currentQuestions[this.currentIndex];

        // Перевірка
        const points = qObj.checkAnswer(this.els.questionContainer);
        this.score += points;

        this.currentIndex++;

        if (this.currentIndex < this.currentQuestions.length) {
            this.renderCurrentQuestion();
        } else {
            this.finishQuiz();
        }
    }

    finishQuiz() {
        this.switchSection('result-section');
        this.els.finalScore.textContent = this.score;
        this.els.finalStudent.textContent = `${this.user.name} (${this.user.group})`;

        // Повідомлення про результат
        let msg = '';
        if (this.score >= 12) msg = "Відмінний результат! Ви майстер циклів.";
        else if (this.score >= 8) msg = "Добре! Але є що підучити.";
        else msg = "Потрібно повторити тему 'Умови та Цикли'.";
        this.els.resultMsg.textContent = msg;

        this.saveResult();
    }

    // === LocalStorage ===
    saveResult() {
        const result = {
            date: new Date().toLocaleString('uk-UA'),
            name: this.user.name,
            group: this.user.group,
            level: this.currentLevel,
            score: this.score
        };

        const history = JSON.parse(localStorage.getItem('jsQuizHistory_v2')) || [];
        history.push(result);
        localStorage.setItem('jsQuizHistory_v2', JSON.stringify(history));
    }

    loadHistory() {
        const history = JSON.parse(localStorage.getItem('jsQuizHistory_v2')) || [];
        const list = this.els.historyList;
        list.innerHTML = '';

        if (history.length === 0) {
            list.innerHTML = '<li style="color:gray; text-align:center;">Історія порожня</li>';
            return;
        }

        // Показуємо останні 10 результатів
        history.slice(-10).reverse().forEach(res => {
            const li = document.createElement('li');
            li.innerHTML = `
                <strong>${res.score} балів</strong> (${res.level}) - 
                ${res.name}, ${res.group} <br>
                <small>${res.date}</small>
            `;
            list.appendChild(li);
        });
    }
}

// Запуск
document.addEventListener('DOMContentLoaded', () => {
    new QuizApp();
});