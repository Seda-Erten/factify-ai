import pandas as pd
from transformers import pipeline
import time
from sklearn.metrics import classification_report, accuracy_score

def evaluate_model():
    print("Yerel Hakim Model (factcheck-judge-model) yükleniyor...")
    try:
        # Modeli pipeline olarak yükle
        # CPU veya GPU üzerinde çalışacak şekilde otomatik ayarlanır
        classifier = pipeline("text-classification", 
                            model="app/factcheck-judge-model", 
                            tokenizer="app/factcheck-judge-model",
                            device=-1) # -1 CPU, 0 GPU
        print("Model basariyla yuklendi!")
    except Exception as e:
        print(f"Model yüklenirken hata oluştu: {e}")
        return

    # Veri setini yükle
    print("\nVeri seti okunuyor: balanced_factcheck_data.csv...")
    try:
        df = pd.read_csv("balanced_factcheck_data.csv")
    except Exception as e:
        print(f"Veri seti bulunamadı: {e}")
        return

    # Test için rastgele 100 örnek seçelim (Hızlı sonuç almak için)
    # Daha kapsamlı test için bu sayıyı artırabilirsiniz (örneğin 500)
    test_size = 100
    if len(df) > test_size:
        test_df = df.sample(n=test_size, random_state=42).copy()
    else:
        test_df = df.copy()

    print(f"\n{len(test_df)} adet test verisi üzerinde performans ölçümü başlıyor...\n")

    y_true = []
    y_pred = []
    
    start_time = time.time()
    
    for index, row in test_df.iterrows():
        claim = str(row['claim'])
        evidence = str(row['evidence'])
        true_label = row['label']
        
        # RoBERTa modeli iddia ve kanıtı birleştirerek alır: <s> claim </s></s> evidence </s>
        input_text = f"<s> {claim} </s></s> {evidence} </s>"
        
        # Çok uzun metinleri kes (Modelin max limiti genellikle 512 token'dır)
        # Metin karakter bazında kısaltılır
        if len(input_text) > 1500:
            input_text = input_text[:1500]

        try:
            # Model Tahmini
            result = classifier(input_text, truncation=True, max_length=512)
            predicted_label_str = result[0]['label'] # Örn: 'LABEL_0', 'LABEL_1'
            
            # LABEL_0 -> 0 formatına çevir
            predicted_label = int(predicted_label_str.split('_')[-1])
            
            y_true.append(true_label)
            y_pred.append(predicted_label)
            
        except Exception as e:
            print(f"Tahmin hatası atlandı: {e}")
            continue

    end_time = time.time()
    
    print("-" * 50)
    print("MODEL TEST SONUCLARI RAPORU")
    print("-" * 50)
    
    # Doğruluk (Accuracy) hesaplama
    accuracy = accuracy_score(y_true, y_pred)
    print(f"Genel Doğruluk (Accuracy) Oranı : %{accuracy * 100:.2f}")
    print(f"Test Süresi                     : {end_time - start_time:.2f} saniye")
    
    print("\nSınıf Bazlı Detaylı Rapor:")
    print("0: Yalan, 1: Doğru, 2: Alakasız\n")
    
    # Detaylı Rapor
    report = classification_report(y_true, y_pred, target_names=["Yalan (0)", "Doğru (1)", "Alakasız (2)"], zero_division=0)
    print(report)

if __name__ == "__main__":
    evaluate_model()
