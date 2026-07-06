import csv
import math
import sys

def load_dataset(filepath):
    """
    Loads roles and skills from raw_skills.csv.
    Returns:
        roles: A list of dicts: [{'role': 'DevOps', 'skills': ['python', 'cloud', ...]}]
        original_skills: A dict mapping normalized skill name to its original case display name.
    """
    roles = []
    original_skills = {}
    
    try:
        with open(filepath, mode='r', encoding='utf-8-sig') as f:
            reader = csv.DictReader(f)
            for row in reader:
                role_name = row['Role'].strip()
                # Split skills by comma and normalize
                skills_list = [s.strip().replace('\ufeff', '') for s in row['Skills'].split(',')]
                normalized_list = []
                for s in skills_list:
                    norm = s.lower()
                    normalized_list.append(norm)
                    # Keep track of original case representation
                    original_skills[norm] = s
                
                roles.append({
                    'role': role_name,
                    'skills': normalized_list
                })
    except FileNotFoundError:
        print(f"Error: The dataset file '{filepath}' was not found.")
        sys.exit(1)
    
    return roles, original_skills

def calculate_vocabulary(roles):
    """
    Returns a sorted list of all unique normalized skills in the dataset.
    """
    vocab = set()
    for r in roles:
        vocab.update(r['skills'])
    return sorted(list(vocab))

def calculate_idf(roles, vocab):
    """
    Computes IDF for each skill in vocabulary.
    IDF = log_e( Total Documents / Documents containing term t )
    """
    total_docs = len(roles)
    idf = {}
    for skill in vocab:
        docs_with_skill = sum(1 for r in roles if skill in r['skills'])
        # Natural logarithm
        idf[skill] = math.log(total_docs / docs_with_skill)
    return idf

def compute_tf_idf_vectors(roles, vocab, idf):
    """
    Computes TF-IDF vector for each role.
    TF = 1 / Total skills in role (if skill present, else 0)
    TF-IDF = TF * IDF
    Returns:
        role_vectors: A dict mapping role name to its vector (dict of skill -> tfidf)
    """
    role_vectors = {}
    for r in roles:
        role_name = r['role']
        skills_set = set(r['skills'])
        num_skills = len(r['skills'])
        
        vector = {}
        for skill in vocab:
            if skill in skills_set:
                tf = 1.0 / num_skills
                vector[skill] = tf * idf[skill]
            else:
                vector[skill] = 0.0
        role_vectors[role_name] = vector
    return role_vectors

def calculate_cosine_similarity(query_vector, doc_vector):
    """
    Calculates the cosine similarity between two vectors.
    """
    # Dot product
    dot_product = sum(query_vector.get(s, 0.0) * doc_vector.get(s, 0.0) for s in query_vector)
    
    # Magnitudes
    query_mag = math.sqrt(sum(val ** 2 for val in query_vector.values()))
    doc_mag = math.sqrt(sum(val ** 2 for val in doc_vector.values()))
    
    if query_mag == 0.0 or doc_mag == 0.0:
        return 0.0
    
    return dot_product / (query_mag * doc_mag)

def recommend_careers(user_skills, roles, vocab, idf, role_vectors):
    """
    Runs the 4-step recommendation pipeline:
    1. Ingestion: normalize user input and match to vocabulary
    2. Scoring: compute query TF-IDF vector and Cosine Similarity
    3. Sorting: sort roles by similarity score descending
    4. Filtering: filter to top 3 roles
    """
    # 1. Ingestion (Normalization)
    normalized_input = [s.strip().replace('\ufeff', '').lower() for s in user_skills if s.strip()]
    if not normalized_input:
        return [], {}

    # 2. Scoring
    # Calculate user query vector
    query_vocab_skills = [s for s in normalized_input if s in vocab]
    num_query_skills = len(normalized_input) # TF denominator is total query skills
    
    query_vector = {skill: 0.0 for skill in vocab}
    for skill in normalized_input:
        if skill in vocab:
            tf = normalized_input.count(skill) / num_query_skills
            query_vector[skill] = tf * idf[skill]
            
    # Calculate similarities and build audit trail
    scores = {}
    audit_data = {}
    for r in roles:
        role_name = r['role']
        doc_vector = role_vectors[role_name]
        
        similarity = calculate_cosine_similarity(query_vector, doc_vector)
        scores[role_name] = similarity
        
        # Collect mathematical details for audit
        overlap_skills = [s for s in normalized_input if s in r['skills']]
        math_details = []
        for s in overlap_skills:
            if s in vocab:
                q_tf = normalized_input.count(s) / num_query_skills
                q_tfidf = q_tf * idf[s]
                d_tf = 1.0 / len(r['skills'])
                d_tfidf = d_tf * idf[s]
                math_details.append({
                    'skill': s,
                    'idf': idf[s],
                    'query_tf': q_tf,
                    'query_tfidf': q_tfidf,
                    'role_tf': d_tf,
                    'role_tfidf': d_tfidf,
                    'product': q_tfidf * d_tfidf
                })
        
        query_mag = math.sqrt(sum(val ** 2 for val in query_vector.values()))
        doc_mag = math.sqrt(sum(val ** 2 for val in doc_vector.values()))
        
        audit_data[role_name] = {
            'overlap_skills': overlap_skills,
            'math_details': math_details,
            'dot_product': sum(q_tfidf * doc_vector.get(s, 0.0) for s, q_tfidf in query_vector.items() if q_tfidf > 0.0),
            'query_magnitude': query_mag,
            'role_magnitude': doc_mag,
            'similarity': similarity
        }

    # 3. Sorting & 4. Filtering
    sorted_recommendations = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    top_3 = sorted_recommendations[:3]
    
    return top_3, audit_data

def main():
    csv_path = "raw_skills.csv"
    roles, original_skills = load_dataset(csv_path)
    vocab = calculate_vocabulary(roles)
    idf = calculate_idf(roles, vocab)
    role_vectors = compute_tf_idf_vectors(roles, vocab, idf)
    
    print("==============================================================")
    print("🤖 Welcome to the AI Career Path Recommender (RoboRecommend) 🤖")
    print("==============================================================")
    print(f"Loaded {len(roles)} career paths and {len(vocab)} unique skills from dataset.")
    print("Let's find the best tech career matches based on your skills!")
    print("--------------------------------------------------------------")
    print("Available sample skills to select from:")
    # Print a few sample skills nicely
    sample_skills = [original_skills[s] for s in vocab[:15]]
    print(", ".join(sample_skills) + ", ...")
    print("--------------------------------------------------------------")
    
    while True:
        try:
            print("\nType your skills separated by commas (minimum 3 is recommended).")
            print("Type 'exit' or 'quit' to close the program.")
            user_input = input("Your Skills: ")
            
            # Check exit commands
            clean_input = user_input.strip().lower()
            if clean_input in ['exit', 'quit', 'bye', 'goodbye']:
                print("\nThank you for using RoboRecommend! Goodbye! 🤖👋")
                break
                
            if not user_input.strip():
                print("⚠️ Input cannot be empty! Please provide some skills.")
                continue
                
            # Parse user skills
            skills = [s.strip().replace('\ufeff', '') for s in user_input.split(',')]
            skills = [s for s in skills if s] # Remove empty inputs
            
            if len(skills) < 1:
                print("⚠️ Please enter at least one skill!")
                continue
                
            # Perform recommendation pipeline
            top_recommendations, audit = recommend_careers(skills, roles, vocab, idf, role_vectors)
            
            if not top_recommendations or all(score == 0 for _, score in top_recommendations):
                print("\n❌ No matching career paths found for those skills in our dataset.")
                print("Try using some of these keywords: Python, Cloud, Automation, Machine Learning, JavaScript, SQL, React...")
                continue
                
            print("\n" + "="*50)
            print("🎯 TOP 3 CAREER RECOMMENDATIONS")
            print("="*50)
            
            for rank, (role, score) in enumerate(top_recommendations, 1):
                match_percentage = score * 100
                print(f"{rank}. {role} - {match_percentage:.2f}% Match")
            
            # Show mathematical breakdown for the Top 1 match
            top_role = top_recommendations[0][0]
            top_score = top_recommendations[0][1]
            
            if top_score > 0.0:
                print("\n" + "-"*50)
                print(f"🧮 MATH BREAKDOWN FOR TOP MATCH: {top_role}")
                print("-"*50)
                details = audit[top_role]
                print(f"• User Input Skills: {', '.join(skills)}")
                print(f"• Matching Skills: {', '.join([original_skills.get(s, s) for s in details['overlap_skills']])}")
                print(f"• Formula:")
                print(f"  Cosine Similarity = DotProduct(User, Role) / (||User|| * ||Role||)")
                print(f"  Cosine Similarity = {details['dot_product']:.5f} / ({details['query_magnitude']:.5f} * {details['role_magnitude']:.5f}) = {details['similarity']:.5f}")
                
                print("\n  Skill Weighting Breakdown (TF-IDF):")
                print(f"  {'Skill':<18} | {'IDF':<8} | {'User TF-IDF':<12} | {'Role TF-IDF':<12} | {'Product':<8}")
                print(f"  {'-'*18}-+-{'-'*8}-+-{'-'*12}-+-{'-'*12}-+-{'-'*8}")
                for item in details['math_details']:
                    s_name = original_skills.get(item['skill'], item['skill'])
                    print(f"  {s_name:<18} | {item['idf']:<8.4f} | {item['query_tfidf']:<12.4f} | {item['role_tfidf']:<12.4f} | {item['product']:<8.4f}")
                print("="*50)
                
        except (KeyboardInterrupt, EOFError):
            print("\n\nProgram interrupted. Goodbye! 🤖👋")
            break

if __name__ == '__main__':
    main()
