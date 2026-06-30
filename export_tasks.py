import os
import psycopg2
import csv
from dotenv import load_dotenv

# Указываем путь к файлу .env в папке backend
dotenv_path = os.path.join(os.path.dirname(__file__), 'backend', '.env')
load_dotenv(dotenv_path=dotenv_path)

DATABASE_URL = os.getenv('DATABASE_URL')

def export_tasks_to_csv():
    if not DATABASE_URL:
        print("Ошибка: Переменная окружения DATABASE_URL не найдена.")
        return

    output_file = 'tasks_export.csv'

    try:
        conn = psycopg2.connect(DATABASE_URL)
        cur = conn.cursor()

        cur.execute("SELECT id, title, description, status, created_at FROM tasks ORDER BY id")
        tasks = cur.fetchall()

        with open(output_file, 'w', newline='', encoding='utf-8') as csvfile:
            csv_writer = csv.writer(csvfile)
            headers = [desc[0] for desc in cur.description]
            csv_writer.writerow(headers)
            csv_writer.writerows(tasks)

        print(f"Данные успешно экспортированы в файл {output_file}")

    except (Exception, psycopg2.Error) as error:
        print("Ошибка при работе с PostgreSQL:", error)
    finally:
        if 'conn' in locals() and conn:
            cur.close()
            conn.close()
            print("Соединение с PostgreSQL закрыто.")

if __name__ == "__main__":
    export_tasks_to_csv()
