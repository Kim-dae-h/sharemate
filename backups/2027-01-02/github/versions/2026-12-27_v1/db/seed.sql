INSERT INTO services (id,name,category,seat_price_aud,discount_rate,max_seats,invite_method) VALUES
('netflix','Netflix','스트리밍',9.93,66,2,'link'),
('youtube','YouTube Premium','영상·음악',6.24,73,5,'same_household'),
('spotify','Spotify','음악',7.14,74,5,'same_household'),
('disney','Disney+','스트리밍',7.49,25,1,'link'),
('google-ai','Google AI Pro','AI·업무',8.04,76,5,'email'),
('ms365','Microsoft 365 Family','업무',4.72,74,5,'email'),
('nordpass','NordPass Family','보안',3.85,NULL,5,'email'),
('duolingo','Duolingo Super','학습',4.71,68,5,'link'),
('quizlet','Quizlet Family','학습',4.00,NULL,4,'link'),
('nintendo','Nintendo Switch Online','게임',2.91,51,7,'email')
ON CONFLICT (id) DO NOTHING;
