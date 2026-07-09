export const SAMPLE_HTML_HINDI = `<!DOCTYPE html>
<html lang="hi">
<head>
    <meta charset="UTF-8">
    <title>ऊष्मागतिकी का प्रथम नियम - गतिविधि</title>
    <style>
        body { 
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; 
            background-color: #f8fafc; 
            padding: 30px; 
            color: #1e293b; 
            margin: 0;
        }
        .container {
            max-width: 650px;
            margin: 0 auto;
        }
        .card { 
            background: white; 
            border-radius: 12px; 
            padding: 32px; 
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05); 
            border: 1px solid #e2e8f0;
        }
        h1 {
            color: #0f172a;
            font-size: 24px;
            margin-top: 0;
            border-bottom: 2px solid #3b82f6;
            padding-bottom: 12px;
        }
        .grade-tag {
            background-color: #eff6ff;
            color: #1d4ed8;
            padding: 4px 10px;
            border-radius: 9999px;
            font-size: 12px;
            font-weight: 600;
            display: inline-block;
            margin-bottom: 16px;
        }
        .highlight { 
            background-color: #fef08a; 
            padding: 2px 6px; 
            border-radius: 4px; 
            font-weight: bold; 
        }
        .equation { 
            background-color: #f1f5f9; 
            padding: 16px; 
            border-radius: 8px; 
            font-family: "Courier New", Courier, monospace; 
            text-align: center; 
            margin: 20px 0;
            font-size: 18px;
            color: #0f172a;
            border: 1px solid #e2e8f0;
        }
        .btn-group {
            display: flex;
            gap: 12px;
            margin-top: 16px;
        }
        .btn { 
            background-color: #2563eb; 
            color: white; 
            border: none; 
            padding: 12px 24px; 
            border-radius: 8px; 
            cursor: pointer; 
            font-size: 15px; 
            font-weight: 500;
            transition: all 0.2s;
            flex: 1;
        }
        .btn:hover { 
            background-color: #1d4ed8; 
            transform: translateY(-1px);
        }
        .btn-secondary {
            background-color: #64748b;
        }
        .btn-secondary:hover {
            background-color: #475569;
        }
        .feedback { 
            margin-top: 20px; 
            padding: 16px;
            border-radius: 8px;
            font-weight: 500; 
            display: none;
        }
        .feedback.success {
            background-color: #f0fdf4;
            color: #166534;
            border: 1px solid #bbf7d0;
        }
        .feedback.error {
            background-color: #fef2f2;
            color: #991b1b;
            border: 1px solid #fca5a5;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="card" id="activity-container">
            <span class="grade-tag">कक्षा 11 - रसायन विज्ञान (NCERT)</span>
            <h1>|||ऊष्मागतिकी||| का प्रथम नियम</h1>
            
            <p>प्रिय छात्रों, आज हम |||ऊर्जा संरक्षण||| के नियम का अध्ययन करेंगे। यह नियम बताता है कि ऊर्जा को न तो बनाया जा सकता है और न ही नष्ट किया जा सकता है, इसे केवल एक रूप से दूसरे रूप में बदला जा सकता है।</p>
            
            <div class="equation">
                $$\\Delta U = Q - W$$
            </div>

            <p>समीकरण में, $\\Delta U$ आंतरिक ऊर्जा में परिवर्तन है, $Q$ निकाय को स्थानांतरित ऊष्मा है, और $W$ निकाय द्वारा किया गया कार्य है।</p>

            <div class="question-box" style="border-top: 1px solid #e2e8f0; padding-top: 20px; margin-top: 24px;">
                <h3 style="font-size: 16px; margin-bottom: 12px; color: #334155;">प्रश्न: यदि एक विलगित निकाय में कोई ऊष्मा स्थानांतरण नहीं होता है ($Q = 0$) और कोई कार्य नहीं होता है ($W = 0$), तो आंतरिक ऊर्जा $\\Delta U$ का क्या होगा?</h3>
                
                <div class="btn-group">
                    <button class="btn" onclick="checkAnswer(true)">स्थिर रहेगी</button>
                    <button class="btn" onclick="checkAnswer(false)">बढ़ेगी</button>
                    <button class="btn" onclick="checkAnswer(false)">घटेगी</button>
                </div>
                
                <div id="feedback-message" class="feedback"></div>
            </div>
        </div>
    </div>

    <script>
        // Educational Javascript configurations
        const lessonData = {
            "title": "ऊष्मागतिकी का प्रथम नियम",
            "engagingQuestion": "क्या आप जानते हैं कि हमारे शरीर में भी ऊष्मागतिकी का नियम लागू होता है?",
            "correctResponse": "बधाई हो! यह सही है। चूँकि $Q=0$ और $W=0$, इसलिए $\\Delta U = 0$ होगा। ऊर्जा स्थिर रहती है।",
            "wrongResponse": "गलत उत्तर! कृपया पुनः प्रयास करें। समीकरण $\\Delta U = Q - W$ पर ध्यान दें।"
        };

        function checkAnswer(isCorrect) {
            const feedback = document.getElementById("feedback-message");
            feedback.style.display = "block";
            
            if (isCorrect) {
                feedback.className = "feedback success";
                feedback.innerHTML = "<strong>" + lessonData.correctResponse + "</strong>";
            } else {
                feedback.className = "feedback error";
                feedback.innerHTML = "<strong>" + lessonData.wrongResponse + "</strong>";
            }
        }
    </script>
</body>
</html>`;
