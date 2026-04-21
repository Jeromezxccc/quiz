/**
 * quiz.js - Handles quiz rendering, timer, and submission logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // Only run if on the quiz page
    if (!document.getElementById('questionsContainer')) return;

    // Reset cheat stats for the new quiz run
    localStorage.setItem('cheat_tab_switches', 0);
    localStorage.setItem('cheat_window_blurs', 0);

    // Mock Data for questions
    const MOCK_QUESTIONS = [
        {
            id: 1,
            text: "What does HTML stand for?",
            options: [
                "Hyper Text Preprocessor",
                "Hyper Text Markup Language",
                "Hyper Text Multiple Language",
                "Hyper Tool Multi Language"
            ],
            correctIndex: 1
        },
        {
            id: 2,
            text: "Which of the following is executed on the client side?",
            options: [
                "PHP",
                "Node.js",
                "JavaScript",
                "Java Spring Boot"
            ],
            correctIndex: 2
        },
        {
            id: 3,
            text: "Which CSS property is used to change the background color?",
            options: [
                "color",
                "bgcolor",
                "background-color",
                "background-image"
            ],
            correctIndex: 2
        },
        {
            id: 4,
            text: "In JavaScript, what is used to declare a block-scoped variable?",
            options: [
                "var",
                "let",
                "const",
                "Both let and const"
            ],
            correctIndex: 3
        },
        {
            id: 5,
            text: "What does CSS stand for?",
            options: [
                "Colorful Style Sheets",
                "Creative Style Sheets",
                "Cascading Style Sheets",
                "Computer Style Sheets"
            ],
            correctIndex: 2
        }
    ];

    const container = document.getElementById('questionsContainer');

    // Render Questions
    MOCK_QUESTIONS.forEach((q, qIndex) => {
        const block = document.createElement('div');
        block.className = 'question-block';

        const title = document.createElement('div');
        title.className = 'question-text';
        title.textContent = `${qIndex + 1}. ${q.text}`;
        block.appendChild(title);

        const optionsDiv = document.createElement('div');
        optionsDiv.className = 'options';

        q.options.forEach((opt, oIndex) => {
            const label = document.createElement('label');
            label.className = 'option-label';

            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = `question_${q.id}`;
            radio.value = oIndex;
            radio.required = true;

            label.appendChild(radio);
            label.appendChild(document.createTextNode(` ${opt}`));
            optionsDiv.appendChild(label);
        });

        block.appendChild(optionsDiv);
        container.appendChild(block);
    });

    // Timer Logic (10 minutes)
    let timeRemaining = 10 * 60; // 600 seconds
    const timeDisplay = document.getElementById('timeDisplay');
    const timerGroup = document.getElementById('timerGroup');

    const updateTimeDisplay = () => {
        const mins = Math.floor(timeRemaining / 60);
        const secs = timeRemaining % 60;
        timeDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

        if (timeRemaining <= 60) {
            timerGroup.classList.add('timer-warning');
        }
    };

    updateTimeDisplay();

    const timerInterval = setInterval(() => {
        timeRemaining--;
        updateTimeDisplay();

        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            submitQuiz(true); // auto submit
        }
    }, 1000);

    // Quiz Submission
    const quizForm = document.getElementById('quizForm');

    const submitQuiz = (isAuto = false) => {
        clearInterval(timerInterval);

        let score = 0;

        // Calculate score
        MOCK_QUESTIONS.forEach(q => {
            const selected = document.querySelector(`input[name="question_${q.id}"]:checked`);
            if (selected && parseInt(selected.value) === q.correctIndex) {
                score++;
            }
        });

        // Save to localStorage
        localStorage.setItem('quiz_score', score);
        localStorage.setItem('quiz_total', MOCK_QUESTIONS.length);

        if (isAuto) {
            alert("Time is up! Submitting automatically.");
        }

        window.location.href = 'result.html';
    };

    quizForm.addEventListener('submit', (e) => {
        e.preventDefault();

        if (confirm("Are you sure you want to submit your quiz?")) {
            submitQuiz(false);
        }
    });

});
